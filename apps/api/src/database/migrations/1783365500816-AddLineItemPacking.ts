import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLineItemPacking1783365500816 implements MigrationInterface {
    name = 'AddLineItemPacking1783365500816'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resident_order_line_items" ADD "packedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resident_order_line_items" DROP COLUMN "packedAt"`);
    }

}
