import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Society } from './entities/society.entity';
import { SocietyController } from './society.controller';
import { SocietyService } from './society.service';

@Module({
  imports: [TypeOrmModule.forFeature([Society])],
  controllers: [SocietyController],
  providers: [SocietyService],
})
export class SocietyModule {}
