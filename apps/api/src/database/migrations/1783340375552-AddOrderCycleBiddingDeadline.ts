import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrderCycleBiddingDeadline1783340375552 implements MigrationInterface {
    name = 'AddOrderCycleBiddingDeadline1783340375552'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_cycles" ADD "biddingDeadlineAt" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "order_cycles" ADD "biddingClosedNotifiedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_cycles" DROP COLUMN "biddingClosedNotifiedAt"`);
        await queryRunner.query(`ALTER TABLE "order_cycles" DROP COLUMN "biddingDeadlineAt"`);
    }

}
