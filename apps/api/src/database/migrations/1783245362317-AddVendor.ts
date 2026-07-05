import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVendor1783245362317 implements MigrationInterface {
  name = 'AddVendor1783245362317';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."vendors_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "vendors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "mobile" character varying NOT NULL, "email" character varying NOT NULL, "status" "public"."vendors_status_enum" NOT NULL DEFAULT 'active', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e19f798ce6843cfbddb0a6d06bb" UNIQUE ("mobile"), CONSTRAINT "PK_9c956c9797edfae5c6ddacc4e6e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."vendor_signup_requests_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TABLE "vendor_signup_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "mobile" character varying NOT NULL, "email" character varying NOT NULL, "status" "public"."vendor_signup_requests_status_enum" NOT NULL DEFAULT 'pending', "requestedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d47ae82ada9f88f750124c7af32" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "vendor_signup_requests"`);
    await queryRunner.query(
      `DROP TYPE "public"."vendor_signup_requests_status_enum"`,
    );
    await queryRunner.query(`DROP TABLE "vendors"`);
    await queryRunner.query(`DROP TYPE "public"."vendors_status_enum"`);
  }
}
