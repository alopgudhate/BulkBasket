import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { JwtPayload } from '../auth/auth.service';

function orderCycleRoom(orderCycleId: string): string {
  return `order-cycle:${orderCycleId}`;
}

const ACTIVITY_ROOM = 'activity';

/**
 * Authenticated connection shell, plus per-order-cycle rooms for live bid
 * status (Phase 4: "bidding closed" only — no cross-vendor bid visibility,
 * no cross-device draft syncing). Later phases (Activity feed) add more
 * `@SubscribeMessage` handlers / emits on top of this without touching the
 * auth handshake.
 */
@WebSocketGateway({ cors: true })
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private readonly server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(@ConnectedSocket() client: Socket) {
    const token = this.extractToken(client);
    if (!token) {
      this.logger.warn(
        `Client ${client.id} connected without a token — disconnecting`,
      );
      client.disconnect(true);
      return;
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      (client.data as { user?: JwtPayload }).user = payload;
      this.logger.log(
        `Client ${client.id} authenticated as ${payload.username} (${payload.role})`,
      );
      if (payload.role === 'super_admin') {
        client.join(ACTIVITY_ROOM);
      }
    } catch {
      this.logger.warn(
        `Client ${client.id} sent an invalid token — disconnecting`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client ${client.id} disconnected`);
  }

  @SubscribeMessage('join-order-cycle')
  handleJoinOrderCycle(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { orderCycleId: string },
  ) {
    client.join(orderCycleRoom(body.orderCycleId));
  }

  emitBiddingClosed(orderCycleId: string): void {
    this.server.to(orderCycleRoom(orderCycleId)).emit('bidding-closed', {
      orderCycleId,
    });
  }

  emitBidAwarded(
    orderCycleId: string,
    payload: Record<string, unknown>,
  ): void {
    this.server.to(orderCycleRoom(orderCycleId)).emit('bid-awarded', payload);
    this.server.to(ACTIVITY_ROOM).emit('activity', {
      type: 'bid_awarded',
      orderCycleId,
      ...payload,
      at: new Date().toISOString(),
    });
  }

  // Admin-only — never broadcast to the per-cycle room, which vendors also
  // join; leaking a submission there would reveal competing vendors' prices.
  emitBidSubmitted(
    orderCycleId: string,
    payload: Record<string, unknown>,
  ): void {
    this.server.to(ACTIVITY_ROOM).emit('activity', {
      type: 'bid_submitted',
      orderCycleId,
      ...payload,
      at: new Date().toISOString(),
    });
  }

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake.auth?.token as string | undefined;
    if (authToken) return authToken;

    const header = client.handshake.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      return header.slice('Bearer '.length);
    }

    return undefined;
  }
}
