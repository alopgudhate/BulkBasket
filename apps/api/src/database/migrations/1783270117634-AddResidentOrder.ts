import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddResidentOrder1783270117634 implements MigrationInterface {
  name = 'AddResidentOrder1783270117634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "resident_order_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "residentOrderId" uuid NOT NULL, "itemVariantId" uuid NOT NULL, "quantity" integer NOT NULL, CONSTRAINT "PK_dbde9c138567d1fc5cab9c96629" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."resident_orders_status_enum" AS ENUM('draft', 'submitted')`,
    );
    await queryRunner.query(
      `CREATE TABLE "resident_orders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "flatId" uuid NOT NULL, "orderCycleId" uuid NOT NULL, "status" "public"."resident_orders_status_enum" NOT NULL DEFAULT 'draft', "submittedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_035b84a23604f86b1dde510b4b5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_order_line_items" ADD CONSTRAINT "FK_bac7a38da6dbc54b78048e4a05d" FOREIGN KEY ("residentOrderId") REFERENCES "resident_orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_order_line_items" ADD CONSTRAINT "FK_37bc0da03cade38b849f694070d" FOREIGN KEY ("itemVariantId") REFERENCES "item_variants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_orders" ADD CONSTRAINT "FK_1f0a220a37553df500b16693b21" FOREIGN KEY ("flatId") REFERENCES "flats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_orders" ADD CONSTRAINT "FK_501e64ef272f3fd67bcc45d5e85" FOREIGN KEY ("orderCycleId") REFERENCES "order_cycles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "resident_orders" DROP CONSTRAINT "FK_501e64ef272f3fd67bcc45d5e85"`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_orders" DROP CONSTRAINT "FK_1f0a220a37553df500b16693b21"`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_order_line_items" DROP CONSTRAINT "FK_37bc0da03cade38b849f694070d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "resident_order_line_items" DROP CONSTRAINT "FK_bac7a38da6dbc54b78048e4a05d"`,
    );
    await queryRunner.query(`DROP TABLE "resident_orders"`);
    await queryRunner.query(`DROP TYPE "public"."resident_orders_status_enum"`);
    await queryRunner.query(`DROP TABLE "resident_order_line_items"`);
  }
}
