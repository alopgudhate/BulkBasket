import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCatalog1783244608066 implements MigrationInterface {
  name = 'AddCatalog1783244608066';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "item_variants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "categoryId" uuid NOT NULL, "name" character varying NOT NULL, "unit" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d5896ae5b95e6b60d50c6bbe61e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "item_categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_88b385fb344dc44577a3f9e6a76" UNIQUE ("name"), CONSTRAINT "PK_db3359595abacbe15cf2f89c07e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "item_variants" ADD CONSTRAINT "FK_f774b0286cd9885a6845a5ea31c" FOREIGN KEY ("categoryId") REFERENCES "item_categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "item_variants" DROP CONSTRAINT "FK_f774b0286cd9885a6845a5ea31c"`,
    );
    await queryRunner.query(`DROP TABLE "item_categories"`);
    await queryRunner.query(`DROP TABLE "item_variants"`);
  }
}
