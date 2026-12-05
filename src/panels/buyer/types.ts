/**
 * Alıcı Paneli Veri Tipleri ve Varlık Tanımları
 */

export interface BuyerProfile {
  id: string;
  companyName: string;
  country: string;
  buyerType: 'importer' | 'wholesaler' | 'retailer' | 'distributor';
  annualImportVolumeUsd: number;
  preferredIncoterms: ('FOB' | 'CIF' | 'DDP' | 'EXW')[];
  verifiedBuyerBadge: boolean;
  createdAt: string;
}

export interface BuyerRFQRequest {
  id: string;
  buyerId: string;
  title: string;
  hsCode: string;
  targetQuantity: number;
  targetUnitPriceUsd?: number;
  deliveryPort: string;
  incoterms: 'FOB' | 'CIF' | 'DDP' | 'EXW';
  deadline: string;
  status: 'active' | 'closed' | 'fulfilled';
  createdAt: string;
}

export interface BuyerFavoriteSupplier {
  id: string;
  buyerId: string;
  producerCompanyId: string;
  notes?: string;
  savedAt: string;
}
