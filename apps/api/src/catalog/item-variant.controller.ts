import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateItemVariantDto } from './dto/create-item-variant.dto';
import { UpdateItemVariantDto } from './dto/update-item-variant.dto';
import { ItemVariantService } from './item-variant.service';

@UseGuards(JwtAuthGuard)
@Controller('item-variants')
export class ItemVariantController {
  constructor(private readonly variantService: ItemVariantService) {}

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Post()
  create(@Body() dto: CreateItemVariantDto) {
    return this.variantService.create(dto);
  }

  // Readable by any authenticated role — residents browse the catalog too.
  // Only admin's catalog page ever passes includeInactive=true.
  @Get()
  findAll(
    @Query('categoryId') categoryId?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.variantService.findAll(categoryId, includeInactive === 'true');
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.variantService.findOne(id);
  }

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateItemVariantDto) {
    return this.variantService.update(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.variantService.remove(id);
  }
}
