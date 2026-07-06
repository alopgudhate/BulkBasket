import { MigrationInterface, QueryRunner } from "typeorm";

export class AddVendorPincode1783320360756 implements MigrationInterface {
    name = 'AddVendorPincode1783320360756'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Backfill existing vendors with a placeholder so the NOT NULL constraint can
        // be applied without breaking pre-existing rows; Super Admin should update
        // these to the vendor's real serviceable pincode afterward.
        await queryRunner.query(`ALTER TABLE "vendors" ADD "pincode" character varying NOT NULL DEFAULT '000000'`);
        await queryRunner.query(`ALTER TABLE "vendors" ALTER COLUMN "pincode" DROP DEFAULT`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vendors" DROP COLUMN "pincode"`);
    }

}
