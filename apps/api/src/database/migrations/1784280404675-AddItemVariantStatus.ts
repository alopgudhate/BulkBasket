import { MigrationInterface, QueryRunner } from "typeorm";

export class AddItemVariantStatus1784280404675 implements MigrationInterface {
    name = 'AddItemVariantStatus1784280404675'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."item_variants_status_enum" AS ENUM('active', 'inactive')`);
        await queryRunner.query(`ALTER TABLE "item_variants" ADD "status" "public"."item_variants_status_enum" NOT NULL DEFAULT 'active'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "item_variants" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "public"."item_variants_status_enum"`);
    }

}
