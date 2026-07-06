import { MigrationInterface, QueryRunner } from "typeorm";

export class AddVendorOtpAndPushToken1783340189957 implements MigrationInterface {
    name = 'AddVendorOtpAndPushToken1783340189957'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vendors" ADD "otpCode" character varying`);
        await queryRunner.query(`ALTER TABLE "vendors" ADD "otpExpiresAt" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "vendors" ADD "pushToken" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vendors" DROP COLUMN "pushToken"`);
        await queryRunner.query(`ALTER TABLE "vendors" DROP COLUMN "otpExpiresAt"`);
        await queryRunner.query(`ALTER TABLE "vendors" DROP COLUMN "otpCode"`);
    }

}
