import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFlatAndResident1783268913910 implements MigrationInterface {
  name = 'AddFlatAndResident1783268913910';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."flats_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "flats" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "societyId" uuid NOT NULL, "flatNumber" character varying NOT NULL, "status" "public"."flats_status_enum" NOT NULL DEFAULT 'active', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_229aa3211ea674ad860c19effe9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_6aa79e01b1060a333418b150fb" ON "flats"  ("societyId", "flatNumber") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."residents_flatmappingstatus_enum" AS ENUM('pending_approval', 'approved')`,
    );
    await queryRunner.query(
      `CREATE TABLE "residents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "flatId" uuid NOT NULL, "name" character varying NOT NULL, "mobile" character varying NOT NULL, "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "flatMappingStatus" "public"."residents_flatmappingstatus_enum" NOT NULL DEFAULT 'pending_approval', "pushToken" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_524e8b597dfda48f6ab1b48cf37" UNIQUE ("flatId"), CONSTRAINT "UQ_51dfd48b3953e3d6f9fe2efec7f" UNIQUE ("mobile"), CONSTRAINT "REL_524e8b597dfda48f6ab1b48cf3" UNIQUE ("flatId"), CONSTRAINT "PK_4c8d0413ee0e9a4ebbf500f7365" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "flats" ADD CONSTRAINT "FK_442c99c11992c1b6d49ebdd17b9" FOREIGN KEY ("societyId") REFERENCES "societies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "residents" ADD CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37" FOREIGN KEY ("flatId") REFERENCES "flats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "residents" DROP CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flats" DROP CONSTRAINT "FK_442c99c11992c1b6d49ebdd17b9"`,
    );
    await queryRunner.query(`DROP TABLE "residents"`);
    await queryRunner.query(
      `DROP TYPE "public"."residents_flatmappingstatus_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6aa79e01b1060a333418b150fb"`,
    );
    await queryRunner.query(`DROP TABLE "flats"`);
    await queryRunner.query(`DROP TYPE "public"."flats_status_enum"`);
  }
}
