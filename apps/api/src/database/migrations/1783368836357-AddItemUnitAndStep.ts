import { MigrationInterface, QueryRunner } from "typeorm";

export class AddItemUnitAndStep1783368836357 implements MigrationInterface {
    name = 'AddItemUnitAndStep1783368836357'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "item_variants" ADD "step" numeric(6,3) NOT NULL DEFAULT '1'`);

        // Normalize existing free-text unit values before constraining to the enum
        // (dev data has 'unit' from soap/toiletry items, which maps to 'piece').
        await queryRunner.query(`UPDATE "item_variants" SET "unit" = 'piece' WHERE "unit" NOT IN ('kg', 'piece', 'liter', 'dozen')`);
        await queryRunner.query(`CREATE TYPE "public"."item_variants_unit_enum" AS ENUM('kg', 'piece', 'liter', 'dozen')`);
        await queryRunner.query(`ALTER TABLE "item_variants" ALTER COLUMN "unit" TYPE "public"."item_variants_unit_enum" USING "unit"::"public"."item_variants_unit_enum"`);

        await queryRunner.query(`ALTER TABLE "resident_order_line_items" ALTER COLUMN "quantity" TYPE numeric(10,3) USING "quantity"::numeric(10,3)`);
        await queryRunner.query(`ALTER TABLE "bid_line_items" ALTER COLUMN "quantity" TYPE numeric(10,3) USING "quantity"::numeric(10,3)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bid_line_items" ALTER COLUMN "quantity" TYPE integer USING ROUND("quantity")::integer`);
        await queryRunner.query(`ALTER TABLE "resident_order_line_items" ALTER COLUMN "quantity" TYPE integer USING ROUND("quantity")::integer`);

        await queryRunner.query(`ALTER TABLE "item_variants" ALTER COLUMN "unit" TYPE character varying USING "unit"::character varying`);
        await queryRunner.query(`DROP TYPE "public"."item_variants_unit_enum"`);
        await queryRunner.query(`ALTER TABLE "item_variants" DROP COLUMN "step"`);
    }

}
