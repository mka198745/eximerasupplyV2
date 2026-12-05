/**
 * Üretici Paneli Veri Tipleri ve Varlık Tanımları
 */

export interface ProducerCompanyProfile {
  id: string;
  companyName: string;
  taxNumber: string;
  country: string;
  sector: 'tarim' | 'metal' | 'kimya' | 'tekstil' | 'makine' | 'diger';
  productionCapacityMonthly: string;
  exportCertificates: string[];
  verificationStatus: 'verified' | 'pending' | 'rejected';
  createdAt: string;
}

export interface ProducerProduct {
  id: string;
  producerId: string;
  productCode: string;
  title: string;
  hsCode: string; // Harmonisized System Code
  unitPriceUsd: number;
  minimumOrderQuantity: number;
  stockStatus: 'in_stock' | 'produced_on_order' | 'out_of_stock';
  qualityStandard: string;
  createdAt: string;
}

export interface ProducerQuoteResponse {
  id: string;
  rfqId: string;
  producerId: string;
  offeredPriceUsd: number;
  leadTimeDays: number;
  validUntil: string;
  termsAndConditions: string;
  status: 'submitted' | 'accepted' | 'declined';
  createdAt: string;
}
