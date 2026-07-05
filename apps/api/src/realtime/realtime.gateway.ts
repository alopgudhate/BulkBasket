import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import type { JwtPayload } from '../auth/auth.service';

/**
 * Authenticated connection shell only — no events are emitted yet.
 * Later phases (live bid status, Activity feed) add `@SubscribeMessage`
 * handlers / server-initiated emits on top of this without touching the
 * auth handshake.
 */
@WebSocketGateway({ cors: true })
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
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
