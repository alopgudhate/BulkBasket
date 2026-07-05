import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateDistributorDto } from './dto/create-distributor.dto';
import { UpdateDistributorDto } from './dto/update-distributor.dto';
import { DistributorService } from './distributor.service';

@UseGuards(JwtAuthGuard)
@Controller('distributors')
export class DistributorController {
  constructor(private readonly distributorService: DistributorService) {}

  @Post()
  create(@Body() dto: CreateDistributorDto) {
    return this.distributorService.create(dto);
  }

  @Get()
  findAll() {
    return this.distributorService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.distributorService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDistributorDto) {
    return this.distributorService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.distributorService.remove(id);
  }
}
