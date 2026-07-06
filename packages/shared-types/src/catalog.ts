export interface ItemVariant {
  id: string;
  categoryId: string;
  name: string;
  unit: string;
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
  unit: string;
}

export type UpdateItemVariantRequest = Partial<CreateItemVariantRequest>;
