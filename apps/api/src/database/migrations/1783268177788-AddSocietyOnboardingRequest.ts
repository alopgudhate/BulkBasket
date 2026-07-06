import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSocietyOnboardingRequest1783268177788 implements MigrationInterface {
  name = 'AddSocietyOnboardingRequest1783268177788';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."society_onboarding_requests_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TABLE "society_onboarding_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pincode" character varying NOT NULL, "societyName" character varying NOT NULL, "societyAddress" character varying NOT NULL, "requesterName" character varying NOT NULL, "requesterMobile" character varying NOT NULL, "requesterEmail" character varying NOT NULL, "status" "public"."society_onboarding_requests_status_enum" NOT NULL DEFAULT 'pending', "requestedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d5da3c81c13e03730906da6d1f9" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "society_onboarding_requests"`);
    await queryRunner.query(
      `DROP TYPE "public"."society_onboarding_requests_status_enum"`,
    );
  }
}
