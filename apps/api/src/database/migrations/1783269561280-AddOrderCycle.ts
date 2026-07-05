import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderCycle1783269561280 implements MigrationInterface {
  name = 'AddOrderCycle1783269561280';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."order_cycles_status_enum" AS ENUM('open', 'closed_for_orders', 'bidding', 'awarded', 'fulfilled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "order_cycles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "societyId" uuid NOT NULL, "cycleMonth" character varying NOT NULL, "cutoffAt" TIMESTAMP NOT NULL, "status" "public"."order_cycles_status_enum" NOT NULL DEFAULT 'open', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2ab83875886cab56b072d6a3a70" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_cycles" ADD CONSTRAINT "FK_c780bce59c76f4e193ae559deed" FOREIGN KEY ("societyId") REFERENCES "societies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_cycles" DROP CONSTRAINT "FK_c780bce59c76f4e193ae559deed"`,
    );
    await queryRunner.query(`DROP TABLE "order_cycles"`);
    await queryRunner.query(`DROP TYPE "public"."order_cycles_status_enum"`);
  }
}
