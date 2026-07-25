import { MigrationInterface, QueryRunner } from "typeorm";

export class MakeResidentFlatNullable1784288962977 implements MigrationInterface {
    name = 'MakeResidentFlatNullable1784288962977'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "residents" DROP CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37"`);
        await queryRunner.query(`ALTER TABLE "residents" ALTER COLUMN "flatId" DROP NOT NULL`);
        await queryRunner.query(`ALTER TYPE "public"."residents_flatmappingstatus_enum" ADD VALUE 'unmapped'`);
        await queryRunner.query(`ALTER TABLE "residents" ADD CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37" FOREIGN KEY ("flatId") REFERENCES "flats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "residents" DROP CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37"`);
        await queryRunner.query(`CREATE TYPE "public"."residents_flatmappingstatus_enum_old" AS ENUM('pending_approval', 'approved')`);
        await queryRunner.query(`ALTER TABLE "residents" ALTER COLUMN "flatMappingStatus" TYPE "public"."residents_flatmappingstatus_enum_old" USING "flatMappingStatus"::"text"::"public"."residents_flatmappingstatus_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."residents_flatmappingstatus_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."residents_flatmappingstatus_enum_old" RENAME TO "residents_flatmappingstatus_enum"`);
        await queryRunner.query(`ALTER TABLE "residents" ALTER COLUMN "flatId" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "residents" ADD CONSTRAINT "FK_524e8b597dfda48f6ab1b48cf37" FOREIGN KEY ("flatId") REFERENCES "flats"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
