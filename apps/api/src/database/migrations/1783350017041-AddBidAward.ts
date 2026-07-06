import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBidAward1783350017041 implements MigrationInterface {
    name = 'AddBidAward1783350017041'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "bid_awards" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderCycleId" uuid NOT NULL, "vendorId" uuid NOT NULL, "awardedBy" character varying, "isLowestBid" boolean NOT NULL, "overrideReason" character varying, "awardedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_7369c6b0f9aad1d343a4eb4d1aa" UNIQUE ("orderCycleId"), CONSTRAINT "PK_4300922e804e3e9bd1253fa28b5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "bid_awards" ADD CONSTRAINT "FK_7369c6b0f9aad1d343a4eb4d1aa" FOREIGN KEY ("orderCycleId") REFERENCES "order_cycles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bid_awards" ADD CONSTRAINT "FK_f628a2813b153fbf5013ff009a7" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bid_awards" DROP CONSTRAINT "FK_f628a2813b153fbf5013ff009a7"`);
        await queryRunner.query(`ALTER TABLE "bid_awards" DROP CONSTRAINT "FK_7369c6b0f9aad1d343a4eb4d1aa"`);
        await queryRunner.query(`DROP TABLE "bid_awards"`);
    }

}
