import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPacking1783356635023 implements MigrationInterface {
    name = 'AddPacking1783356635023'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_cycles" ADD "readyForHandoffAt" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "resident_orders" ADD "packedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resident_orders" DROP COLUMN "packedAt"`);
        await queryRunner.query(`ALTER TABLE "order_cycles" DROP COLUMN "readyForHandoffAt"`);
    }

}
