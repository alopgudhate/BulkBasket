import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNotification1783245667035 implements MigrationInterface {
  name = 'AddNotification1783245667035';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_usertype_enum" AS ENUM('resident', 'vendor', 'distributor', 'super_admin')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_channel_enum" AS ENUM('email', 'push', 'in_app')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_status_enum" AS ENUM('pending', 'sent', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" character varying NOT NULL, "userType" "public"."notifications_usertype_enum" NOT NULL, "eventType" character varying NOT NULL, "channel" "public"."notifications_channel_enum" NOT NULL, "relatedEntityType" character varying, "relatedEntityId" character varying, "subject" character varying NOT NULL, "body" text NOT NULL, "status" "public"."notifications_status_enum" NOT NULL DEFAULT 'pending', "readAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "sentAt" TIMESTAMP, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_channel_enum"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_usertype_enum"`);
  }
}
