/**
 * Partner Paneli Veri Tipleri ve Varlık Tanımları
 */

export interface PartnerProfile {
  id: string;
  organizationName: string;
  partnerType: 'logistics' | 'customs_broker' | 'inspection_agency' | 'insurance' | 'regional_agent';
  serviceCountries: string[];
  accreditationLevel: 'gold' | 'silver' | 'certified';
  commissionRatePercent: number;
  createdAt: string;
}

export interface PartnerServiceQuote {
  id: string;
  partnerId: string;
  tradeOrderId: string;
  serviceType: 'freight_forwarding' | 'customs_clearance' | 'aql_inspection' | 'cargo_insurance';
  quoteAmountUsd: number;
  estimatedDays: number;
  status: 'pending' | 'accepted' | 'completed';
  createdAt: string;
}
