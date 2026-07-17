export type ItemUnit = 'kg' | 'piece' | 'liter' | 'dozen';

export type ItemVariantStatus = 'active' | 'inactive';

export interface ItemVariant {
  id: string;
  categoryId: string;
  name: string;
  unit: ItemUnit;
  step: number;
  status: ItemVariantStatus;
  createdAt: string;
}

export interface ItemCategory {
  id: string;
  name: string;
  variants: ItemVariant[];
  createdAt: string;
}

export interface CreateItemCategoryRequest {
  name: string;
}

export type UpdateItemCategoryRequest = Partial<CreateItemCategoryRequest>;

export interface CreateItemVariantRequest {
  categoryId: string;
  name: string;
  unit: ItemUnit;
  step: number;
}

export type UpdateItemVariantRequest = Partial<CreateItemVariantRequest> & {
  status?: ItemVariantStatus;
};
