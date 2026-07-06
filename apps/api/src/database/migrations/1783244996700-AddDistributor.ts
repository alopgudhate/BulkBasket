import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDistributor1783244996700 implements MigrationInterface {
  name = 'AddDistributor1783244996700';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "distributors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "mobile" character varying NOT NULL, "passwordHash" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_4cb0b71005a29ef9a5b2fa4971a" UNIQUE ("mobile"), CONSTRAINT "PK_a3741291eb0af96f795b25d90b4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "distributor_society_assignments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "distributorId" uuid NOT NULL, "societyId" uuid NOT NULL, "assignedBy" character varying NOT NULL, "assignedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_519ae3add9bb482b44a259b8beb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "distributor_society_assignments" ADD CONSTRAINT "FK_1b3d0cf597c197579f3c285c7bb" FOREIGN KEY ("distributorId") REFERENCES "distributors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "distributor_society_assignments" ADD CONSTRAINT "FK_a55a37cfeb41e5e71a62bda260e" FOREIGN KEY ("societyId") REFERENCES "societies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "distributor_society_assignments" DROP CONSTRAINT "FK_a55a37cfeb41e5e71a62bda260e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "distributor_society_assignments" DROP CONSTRAINT "FK_1b3d0cf597c197579f3c285c7bb"`,
    );
    await queryRunner.query(`DROP TABLE "distributor_society_assignments"`);
    await queryRunner.query(`DROP TABLE "distributors"`);
  }
}
