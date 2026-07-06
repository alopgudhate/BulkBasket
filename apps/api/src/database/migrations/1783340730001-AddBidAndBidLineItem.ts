import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBidAndBidLineItem1783340730001 implements MigrationInterface {
    name = 'AddBidAndBidLineItem1783340730001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "bid_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "bidId" uuid NOT NULL, "itemVariantId" uuid NOT NULL, "quantity" integer NOT NULL, "unitPrice" numeric(12,2) NOT NULL DEFAULT '0', "lineTotal" numeric(12,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_11d363ca5687549ee2b8271be3e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."bids_status_enum" AS ENUM('in_progress', 'submitted', 'won', 'lost')`);
        await queryRunner.query(`CREATE TABLE "bids" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderCycleId" uuid NOT NULL, "vendorId" uuid NOT NULL, "status" "public"."bids_status_enum" NOT NULL DEFAULT 'in_progress', "submittedAt" TIMESTAMP, "totalAmount" numeric(12,2) NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7950d066d322aab3a488ac39fe5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_c954df3158f8fb69ac3098895f" ON "bids"  ("orderCycleId", "vendorId") `);
        await queryRunner.query(`ALTER TABLE "bid_line_items" ADD CONSTRAINT "FK_ab74a1c7be0d6b2d36ca0151d54" FOREIGN KEY ("bidId") REFERENCES "bids"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bid_line_items" ADD CONSTRAINT "FK_513aa8b849f407bf77f2ae6684b" FOREIGN KEY ("itemVariantId") REFERENCES "item_variants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bids" ADD CONSTRAINT "FK_a8faa38df14c2753a10b429a965" FOREIGN KEY ("orderCycleId") REFERENCES "order_cycles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bids" ADD CONSTRAINT "FK_3fc39feeb36f0b031c90c73003c" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bids" DROP CONSTRAINT "FK_3fc39feeb36f0b031c90c73003c"`);
        await queryRunner.query(`ALTER TABLE "bids" DROP CONSTRAINT "FK_a8faa38df14c2753a10b429a965"`);
        await queryRunner.query(`ALTER TABLE "bid_line_items" DROP CONSTRAINT "FK_513aa8b849f407bf77f2ae6684b"`);
        await queryRunner.query(`ALTER TABLE "bid_line_items" DROP CONSTRAINT "FK_ab74a1c7be0d6b2d36ca0151d54"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c954df3158f8fb69ac3098895f"`);
        await queryRunner.query(`DROP TABLE "bids"`);
        await queryRunner.query(`DROP TYPE "public"."bids_status_enum"`);
        await queryRunner.query(`DROP TABLE "bid_line_items"`);
    }

}
