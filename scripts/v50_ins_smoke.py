#!/usr/bin/env python3
"""EXIMERA v50 — Sigorta Acenteleri Portalı revize master prompt uyum smoke.
Tam zincir: zengin anonim RFQ (EXM-INS-2026-NNNNNN) → teminat satırları → belge →
dağıtım → taslak teklif (EXM-INQ) → gönder → geri çekme talebi/red → seçim →
poliçe talimatı (EXM-INP, preparation) → acente girer + belge → EXIMERA onaylar →
issued/active → sevkiyat + 8 uyarı kuralı → zeyilname akışı → hasar (12 durum).
"""
import io, json, os, sys, time, requests

BASE = 'http://127.0.0.1:3000'
OK = 0
FAIL = []

def chk(cond, label, extra=''):
    global OK
    if cond:
        OK += 1
        print(f'  ✓ {label}')
    else:
        FAIL.append(f'{label} {extra}')
        print(f'  ✗ FAIL {label} {extra}')

def s(msg):
    print(f'\n== {msg}')

import sqlite3 as _sq
def _cleanup():
    i = _sq.connect('data/eximera-insurance.db'); i.execute('PRAGMA foreign_keys=OFF')
    for t in ['insurance_claim_events','insurance_claims','insurance_coverage_alerts','insurance_endorsements',
              'insurance_shipment_events','insurance_shipments','insurance_certificates','insurance_documents','insurance_request_coverages',
              'insurance_idempotency','insurance_user_prefs',
              'insurance_api_events','insurance_inbox_events','insurance_outbox_events','insurance_job_queue','insurance_settings',
              'insurance_audit','insurance_rfq_messages','insurance_policy_coverages','insurance_policies',
              'insurance_quote_coverages','insurance_quotes','insurance_rfq_items','insurance_rfq_agencies','insurance_rfqs','insurance_agencies']:
        try: i.execute(f'DELETE FROM {t}')
        except Exception: pass
    i.commit(); i.commit()
    m = _sq.connect('data/eximera.sqlite'); m.execute('PRAGMA foreign_keys=OFF')
    for t in ['sessions','users']:
        try: m.execute(f"DELETE FROM {t} WHERE username LIKE 'ins_v50%'")
        except Exception: pass
    m.commit(); m.commit()
_cleanup()
for f in __import__('glob').glob('storage/insurance/*'):
    try: __import__('os').remove(f)
    except Exception: pass

S = requests.Session()
def api(method, path, token=None, expect=200, **kw):
    headers = {'x-wxm-request': '1'}
    if token: headers['Authorization'] = f'Bearer {token}'; headers['x-auth-token'] = token
    if kw.pop('json_body', None) is not None: headers['Content-Type'] = 'application/json'
    headers.update(kw.pop('headers', {}) or {})
    r = S.request(method, BASE + path, headers=headers, timeout=30, **kw)
    if expect is not None and r.status_code != expect:
        raise AssertionError(f'{method} {path} → {r.status_code}: {r.text[:300]}')
    return r

def login(username, password):
    r = api('POST', '/api/storage/login', expect=200, json_body=1, data=json.dumps({'username': username, 'password': password}))
    tok = r.json().get('token')
    assert tok, 'login token yok'
    return tok

def upload_ticket(hdr, purpose):
    r = api('POST', '/api/insurance/uploads/ticket', json_body=1, data=json.dumps({'purpose': purpose}), headers=hdr).json()
    assert r.get('ticket'), 'yukleme bileti alinamadi'
    return r['ticket']

PDF = b'%PDF-1.4\n%v50-smoke-test-document\n1 0 obj<</Type/Catalog>>endobj\ntrailer<<>>\n%%EOF'
PNG = b'\x89PNG\r\n\x1a\n' + b'0' * 100

s('FAZ A — İç kurulum (admin + 2 acente)')
admin = login('admin', os.environ.get('ADMIN_PW', 'V50SmokeAdmin!x'))
A = {'Authorization': f'Bearer {admin}', 'x-auth-token': admin}
ag1 = api('POST', '/api/insurance/agencies', json_body=1, data=json.dumps({'name': 'V50 Deniz Sigorta Acentesi', 'country': 'TR', 'city': 'İstanbul', 'email': 'v50a@test.local', 'contactPerson': 'Deniz Acente'}), headers=A).json()
ag2 = api('POST', '/api/insurance/agencies', json_body=1, data=json.dumps({'name': 'V50 Ege Nakliyat Acentesi', 'country': 'TR', 'city': 'İzmir', 'email': 'v50b@test.local'}), headers=A).json()
chk(bool(ag1.get('id')) and bool(ag2.get('id')), '2 acente kaydı')
u1 = api('POST', f"/api/insurance/agencies/{ag1['id']}/users", json_body=1, data=json.dumps({'username': 'ins_v50a', 'password': 'V50Parola!x', 'role': 'ins_agency_owner', 'email': 'v50a@test.local'}), headers=A).json()
u2 = api('POST', f"/api/insurance/agencies/{ag2['id']}/users", json_body=1, data=json.dumps({'username': 'ins_v50b', 'password': 'V50Parola!y', 'role': 'ins_agency_policy'}), headers=A).json()
chk(bool(u1.get('id')) and bool(u2.get('id')), '2 portal kullanıcısı (owner + policy uzmanı)')

s('FAZ B — Zengin anonim RFQ + teminat satırları + belge + dağıtım')
rfq_body = {
    'title': 'V50 Soya Fasulyesi İthalat Sigortası', 'commodity': 'Soya Fasulyesi (Bulk)',
    'productDesc': 'Gıda amaçlı soya fasulyesi, bulk gemi yüklemesi', 'hsCode': '1201.90', 'gtipVerified': True,
    'transportMode': 'sea', 'incoterms': 'CIP', 'originCountry': 'BR', 'originPort': 'Santos',
    'destCountry': 'TR', 'destPort': 'İskenderun', 'transitRoute': 'Santos → Gibraltar → İskenderun',
    'packingType': 'Bulk', 'containerType': '', 'quantity': 25000, 'unit': 'MT', 'weightKg': 25000000,
    'cargoValue': 12500000, 'freightValue': 850000, 'otherCharges': 60000, 'currency': 'USD',
    'coverageRequested': 'ICC (A) + War + Strikes', 'estLoadDate': '2026-12-25', 'requestedLimit': 15000000,
    'voyageStart': '2026-12-25', 'voyageEnd': '2027-01-20', 'priority': 'high',
    'eximeraRef': 'EXM-SH-2026-900123', 'quoteDeadline': '2026-12-30',
    'specialNotes': 'Bulk yükleme; stevedore muafiyeti talep edilebilir', 'internalNotes': 'İÇ: müşteri Sipariş #77',
}
rfq = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps(rfq_body), headers=A).json()
chk(rfq.get('rfqNo') == 'EXM-INS-2026-000001', 'RFQ numarası EXM-INS-2026-000001', str(rfq.get('rfqNo')))
rid = rfq['id']
d = api('GET', f'/api/insurance/rfqs/{rid}', headers=A).json()
chk(d['rfq'].get('hsCode') == '1201.90' and d['rfq'].get('freightValue') == 850000, 'zengin model alanları kayıtlı (GTİP + navlun cent→major 850000)', json.dumps({k: d['rfq'].get(k) for k in ('hsCode', 'freightValue')}))
cov = api('POST', f'/api/insurance/rfqs/{rid}/coverages', json_body=1, data=json.dumps({'items': [
    {'name': 'ICC (A)', 'description': 'Institute Cargo Clauses A', 'requestedLimit': 15000000, 'deductiblePreference': 'Min 2500 USD her olay'},
    {'name': 'War Risks', 'description': 'Institute War Clauses', 'requestedLimit': 12000000},
    {'name': 'Strikes', 'requestedLimit': 12000000, 'specialConditions': 'Kloz referansı ile'}]}), headers=A).json()
chk(cov.get('count') == 3, '3 istenen teminat satırı kaydedildi', str(cov))
doc = api('POST', f'/api/insurance/rfqs/{rid}/documents', headers={**A, 'x-upload-ticket': upload_ticket(A, 'rfq')},
          files={'file': ('ciro-fatura.pdf', io.BytesIO(PDF), 'application/pdf')},
          data={'category': 'cargo', 'title': 'Ciro Fatura #77', 'shareWithAgency': '1'}).json()
chk(bool(doc.get('id')), 'Talep belgesi yüklendi (multipart + sha256 + paylaşımlı)', str(doc))
sent = api('POST', f'/api/insurance/rfqs/{rid}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id'], ag2['id']]}), headers=A).json()
chk(sent.get('sent') == 2, '2 acenteye paralel dağıtım', str(sent))

s('FAZ C — Acente1: kabul → taslak → düzenle → gönder → geri çekme talebi (reddedilir)')
t1 = login('ins_v50a', 'V50Parola!x')
H1 = {'Authorization': f'Bearer {t1}', 'x-auth-token': t1}
ov = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk(ov.get('stats', {}).get('newRequests') == 1, 'portal overview stats.newRequests=1', json.dumps(ov.get('stats')))
pd = api('GET', f'/api/insurance/portal/rfqs/{rid}', headers=H1).json()
chk(pd['rfq']['myStatus'] in ('viewed', 'assigned'), 'RFQ detay görüntülenir (assigned→viewed işaretlenir)', pd['rfq']['myStatus'])
chk(len(pd.get('coverages', [])) == 3, 'acente istenen teminat satırlarını görür', str(len(pd.get('coverages', []))))
chk(len(pd.get('documents', [])) == 1, 'paylaşılan talep belgesini görür', str(len(pd.get('documents', []))))
api('POST', f'/api/insurance/portal/rfqs/{rid}/accept', json_body=1, data='{}', headers=H1)
draft = api('POST', f'/api/insurance/portal/rfqs/{rid}/quote-draft', json_body=1, data=json.dumps({
    'insurerCompany': 'V50 Sigorta A.Ş.', 'branch': 'marine_cargo', 'iccClause': 'icc_a',
    'insuredValue': 15000000, 'premiumRatePct': '', 'premiumRateBp': 25, 'taxBp': 150, 'chargesAmount': 5000, 'extraPremium': 20000,
    'rateSource': 'Sigorta şirketi 2026 marine tarife teyidi (e-posta 15.12.2026)', 'validUntil': '2027-01-31',
    'policyIssueDays': 5, 'requiredDocs': 'Fatura, packing list, konşimento', 'deductible': 250000,
    'coverages': [
        {'name': 'ICC (A)', 'coverageLimit': 15000000, 'deductible': 250000},
        {'name': 'War Risks', 'coverageLimit': 12000000},
        {'name': 'Strikes', 'coverageLimit': 12000000, 'clauseRef': 'IS/STR-4'}]}), headers=H1).json()
chk(draft.get('quoteNo') == 'EXM-INQ-2026-000001', 'taslak teklif no EXM-INQ-2026-000001', str(draft.get('quoteNo')))
chk(draft.get('status') == 'draft', 'taslak status=draft', str(draft.get('status')))
q1 = draft['id']
up = api('PATCH', f'/api/insurance/portal/quotes/{q1}', json_body=1, data=json.dumps({'premiumRateBp': 30, 'deductible': 300000, 'franchise': 50000, 'subLimit': 1000000, 'coverages': [
    {'name': 'ICC (A)', 'coverageLimit': 15000000, 'deductible': 300000, 'franchise': 50000, 'subLimit': 1000000},
    {'name': 'War Risks', 'coverageLimit': 12000000},
    {'name': 'Strikes', 'coverageLimit': 12000000, 'clauseRef': 'IS/STR-4'}]}), headers=H1).json()
chk(up.get('ok') is True, 'taslak düzenlendi (oran 30bp + franchise + alt limit)')
sub = api('POST', f'/api/insurance/portal/quotes/{q1}/submit', json_body=1, data='{}', headers=H1).json()
# net = round(15000000*30/10000)+20000 = 45000+20000 = 65000 ; tax = round(65000*150/10000)=975 ; gross = 65000+975+5000 = 70975
chk(sub.get('premium', {}).get('gross') == 70975, 'deterministik prim: brüt 70975 USD (net 65000 + vergi 975 + masraf 5000)', json.dumps(sub.get('premium')))
wr = api('POST', f'/api/insurance/portal/quotes/{q1}/withdraw-request', json_body=1, data=json.dumps({'reason': 'Sigortacı tarife revizyonu bekleniyor'}), headers=H1).json()
chk(wr.get('ok') is True, 'geri çekme talebi açıldı (withdraw_requested)')
wd = api('POST', f'/api/insurance/quotes/{q1}/withdraw-decision', json_body=1, data=json.dumps({'approve': False}), headers=A).json()
chk(wd.get('status') == 'submitted', 'iç birim geri çekme talebini REDDETTİ → teklif submitted kaldı')
qchk = api('GET', f'/api/insurance/assist/quotes/{rid}', headers=A).json()
chk(isinstance(qchk.get('checks'), list) and len(qchk['checks']) == 1 and qchk['checks'][0]['quoteNo'] == 'EXM-INQ-2026-000001', 'teklif kontrol asistanı: 1 teklif, prim tutarlı', json.dumps(qchk.get('checks'))[:160])
chk(not [i for i in qchk['checks'][0]['issues'] if i['severity'] == 'error'], 'asistan hata bulmadı (prim tutarlı + kaynak var)', json.dumps(qchk['checks'][0]['issues']))

s('FAZ D — Acente2: teklif vermez (decline)')
t2 = login('ins_v50b', 'V50Parola!y')
H2 = {'Authorization': f'Bearer {t2}', 'x-auth-token': t2}
api('GET', f'/api/insurance/portal/rfqs/{rid}', headers=H2)
dec = api('POST', f'/api/insurance/portal/rfqs/{rid}/decline', json_body=1, data=json.dumps({'reason': 'Bulk yükleme riskimizde değil'}), headers=H2).json()
chk(dec.get('ok') is True, 'acente2 teklif vermedi (declined)')

s('FAZ E — Seçim (insan kararı) → Poliçe talimatı → acente girer/belge yükler → EXIMERA düzenler')
d = api('GET', f'/api/insurance/rfqs/{rid}', headers=A).json()
chk(len(d['quotes']) == 1 and d['quotes'][0]['status'] == 'submitted', 'iç karşılaştırma: 1 teklif submitted (acente2 teklifi yok)', str(len(d['quotes'])))
sel = api('POST', f"/api/insurance/quotes/{q1}/select", json_body=1, data='{}', headers=A).json()
chk(sel.get('ok') is True, 'tekli teklif seçimi (kabul)')
d2 = api('GET', f'/api/insurance/rfqs/{rid}', headers=A).json()
chk(d2['rfq']['status'] == 'awarded', 'RFQ awarded', d2['rfq']['status'])
pol = api('POST', '/api/insurance/policies', json_body=1, data=json.dumps({'quoteId': q1, 'startDate': '2026-12-24', 'endDate': '2027-01-31'}), headers=A).json()
chk(pol.get('policyNo') == 'EXM-INP-2026-000001', 'poliçe talimatı EXM-INP-2026-000001', str(pol.get('policyNo')))
pid = pol['id']
pdetail = api('GET', f'/api/insurance/policies/{pid}', headers=A).json()
chk(pdetail['policy']['status'] == 'preparation', 'poliçe durumu preparation (talimat aşaması)', pdetail['policy']['status'])
pupd = api('PATCH', f'/api/insurance/portal/policies/{pid}', json_body=1, data=json.dumps({
    'insurerPolicyNo': 'MAR-CARGO-2026-778899', 'policyholder': 'V50 İthalat Sanayi A.Ş. (acente beyanı)',
    'insuredParty': 'V50 İthalat Sanayi A.Ş.', 'beneficiary': 'V50 Bankası (leasing tahsisi)',
    'startDate': '2026-12-24', 'endDate': '2027-01-31'}), headers=H1).json()
chk(pupd.get('ok') is True, 'acente poliçe talimat bilgilerini girdi (sigortacı no + ettiren + sigortalı + lehtar)')
pdoc = api('POST', f'/api/insurance/portal/policies/{pid}/documents', headers={**H1, 'x-upload-ticket': upload_ticket(H1, 'policy')},
           files={'file': ('police-taslak.pdf', io.BytesIO(PDF), 'application/pdf')},
           data={'category': 'policy', 'title': 'Poliçe taslağı (acente yükleme)'}).json()
chk(bool(pdoc.get('id')), 'acente poliçe belgesi yükledi')
api('PATCH', f"/api/insurance/documents/{pdoc['id']}", json_body=1, data=json.dumps({'status': 'approved', 'reviewNote': 'Taslak tutarlı — onaylandı'}), headers=A)
chk(True, 'EXIMERA belgeyi onayladı (share_with_agency varsayılan kapalı)')
pstatus = api('PATCH', f'/api/insurance/policies/{pid}/status', json_body=1, data=json.dumps({'status': 'issued'}), headers=A).json()
chk(pstatus.get('status') == 'issued', 'poliçe düzenlendi (issued)')
bad = api('PATCH', f'/api/insurance/policies/{pid}/status', expect=400, json_body=1, data=json.dumps({'status': 'preparation'}), headers=A)
chk(bad.status_code == 400, 'geçersiz durum geçişi reddedildi (issued→preparation)')
pdetail2 = api('GET', f'/api/insurance/policies/{pid}', headers=A).json()
chk(pdetail2['policy'].get('insurerPolicyNo') == 'MAR-CARGO-2026-778899', 'sigortacı poliçe no kayıtlı')
pA = api('GET', f'/api/insurance/portal/policies/{pid}', headers=H1).json()
chk(pA['instruction'] is not None and pA['instruction']['quoteNo'] == 'EXM-INQ-2026-000001', 'acente talimat ekranı: teklif talimatı görünür')
chk(any(x['status'] == 'approved' for x in pA['policy']['documents']), 'acente onaylanmış belgeyi görür')

s('FAZ F — Sevkiyat takibi + kapsam uyarı motoru (8 kural)')
sh = api('POST', f'/api/insurance/rfqs/{rid}/shipments', json_body=1, data=json.dumps({
    'shipmentRef': 'EXM-SH-2026-900123', 'commodity': 'Soya Fasulyesi Bulk', 'quantity': 25000, 'unit': 'MT',
    'insuredValue': 15000000, 'currency': 'USD', 'transportMode': 'sea', 'originPort': 'Santos',
    'destPort': 'İskenderun', 'vesselName': 'MV V50 PIONEER', 'voyageNo': 'V-001', 'estLoadDate': '2026-12-25',
    'estArrivalDate': '2027-01-18'}), headers=A).json()
chk(bool(sh.get('id')) and sh.get('shipmentRef') == 'EXM-SH-2026-900123', 'sevkiyat kaydı açıldı (insurance_status=requested)', str(sh))
sid = sh['id']
api('PATCH', f'/api/insurance/shipments/{sid}', json_body=1, data=json.dumps({'shipmentStatus': 'loading', 'actLoadDate': '2026-12-23'}), headers=A)
al1 = api('GET', '/api/insurance/tracking/alerts', headers=A).json()
types1 = [a['alertType'] for a in al1['alerts']]
chk('date_mismatch' in types1, 'uyarı: poliçe başlangıcı fiilî yüklemeden sonra (date_mismatch)', str(types1))
updA = api('PATCH', f'/api/insurance/shipments/{sid}', json_body=1, data=json.dumps({'originPort': 'Rio Grande', 'destPort': 'Mersin'}), headers=H1).json()
chk(updA.get('ok') is True, 'acente rota güncelledi (ação değişiklik olayı kaydedildi)')
al2 = api('GET', '/api/insurance/tracking/alerts', headers=A).json()
types2 = [a['alertType'] for a in al2['alerts']]
chk('route_changed' in types2, 'uyarı: rota değişikliği (route_changed)', str(types2))
alert_id = next(a['id'] for a in al2['alerts'] if a['alertType'] == 'route_changed')
api('POST', f'/api/insurance/alerts/{alert_id}', json_body=1, data=json.dumps({'status': 'ack'}), headers=A)
chk(True, 'uyarı "fark edildi" olarak işaretlendi')
api('POST', f'/api/insurance/shipments/{sid}/events', json_body=1, data=json.dumps({'event': 'loading_started', 'note': 'Yükleme Rio Grande limanında başladı'}), headers=H1)
chk(True, 'acente sevkiyat olayı ekledi')
tr = api('GET', '/api/insurance/tracking', headers=A).json()
row = next(r for r in tr['rows'] if r['requestId'] == rid)
chk(row['shipmentRef'] == 'EXM-SH-2026-900123' and row['policyStatus'] == 'issued' and row['insuranceStatus'] == 'policy_issued', 'takip satırı: sevkiyat + poliçe durumu ayrı alanlarda', json.dumps({k: row[k] for k in ('shipmentRef', 'policyStatus', 'insuranceStatus', 'shipmentStatus')}))
psh = api('GET', '/api/insurance/portal/shipments', headers=H1).json()
chk(len(psh['shipments']) == 1 and psh['shipments'][0]['insuranceStatus'] == 'policy_issued', 'acente sevkiyat listesi (insurance_status policy_issued)')

s('FAZ G — Zeyilname akışı: talep → sigortacı onayı → belge → EXIMERA kararı')
end1 = api('POST', f'/api/insurance/policies/{pid}/endorsements', json_body=1, data=json.dumps({
    'type': 'route', 'reason': 'Yükleme limanı Santos → Rio Grande değişikliği', 'oldValue': 'Santos → İskenderun',
    'newValue': 'Rio Grande → Mersin', 'extraPremium': 12000}), headers=A).json()
chk(end1.get('endorsementNo') == 'EXM-IND-2026-000001', 'zeyilname no EXM-IND-2026-000001', str(end1.get('endorsementNo')))
eid = end1['id']
badEnd = api('PATCH', f'/api/insurance/portal/endorsements/{eid}', expect=400, json_body=1, data=json.dumps({'status': 'document_uploaded'}), headers=H1)
chk(badEnd.status_code == 400, 'requested→document_uploaded geçersiz (önce sigortacı onayı)')
api('PATCH', f'/api/insurance/portal/endorsements/{eid}', json_body=1, data=json.dumps({'status': 'insurer_approval', 'extraPremium': 12000}), headers=H1)
chk(True, 'acente sigortacıya bildirdi (insurer_approval)')
api('POST', f'/api/insurance/portal/endorsements/{eid}/documents', headers={**H1, 'x-upload-ticket': upload_ticket(H1, 'endorsement')},
    files={'file': ('zeyilname.pdf', io.BytesIO(PDF), 'application/pdf')}, data={'title': 'Zeyilname belgesi'})
api('PATCH', f'/api/insurance/portal/endorsements/{eid}', json_body=1, data=json.dumps({'status': 'document_uploaded'}), headers=H1)
chk(True, 'acente zeyilname belgesini yükledi (document_uploaded)')
decEnd = api('PATCH', f'/api/insurance/endorsements/{eid}/decide', json_body=1, data=json.dumps({'decision': 'approved', 'notes': 'Kloz tutarlı'}), headers=A).json()
chk(decEnd.get('decision') == 'approved', 'EXIMERA zeyilnameyi onayladı')
pdetail3 = api('GET', f'/api/insurance/policies/{pid}', headers=A).json()
chk(pdetail3['policy']['status'] == 'endorsed', 'poliçe endorsed durumuna geçti', pdetail3['policy']['status'])
enList = api('GET', '/api/insurance/endorsements', headers=A).json()
chk(enList['total'] == 1 and enList['endorsements'][0]['extraPremium'] == 12000, 'zeyilname listesi + ek prim major gösterim (12000 USD)', str(enList['endorsements'][0]['extraPremium']))

s('FAZ H — Hasar bildirimi ve 12 durum akışı')
cl1 = api('POST', f'/api/insurance/policies/{pid}/claims', json_body=1, data=json.dumps({
    'claimDate': '2026-12-28', 'shipmentRef': 'EXM-SH-2026-900123',
    'description': 'Yükleme sırasında konteynere su sızması — kısmi emtia zararı',
    'estimatedAmount': 3500000, 'currency': 'USD'}), headers=A).json()
chk(cl1.get('claimNo') == 'EXM-INC-2026-000001', 'hasar dosyası EXM-INC-2026-000001', str(cl1.get('claimNo')))
cid = cl1['id']
badCl = api('PATCH', f'/api/insurance/claims/{cid}/status', expect=400, json_body=1, data=json.dumps({'status': 'paid'}), headers=A)
chk(badCl.status_code == 400, 'geçersiz hasar geçişi reddedildi (reported→paid)')
api('PATCH', f'/api/insurance/portal/claims/{cid}', json_body=1, data=json.dumps({'status': 'submitted_to_insurer', 'insurerFileRef': 'SGK-2026-4455', 'note': 'Sigortacıya bildirildi'}), headers=H1)
chk(True, 'acente sigortacıya bildirdi + dosya referansı girdi')
for st in ('under_review', 'survey_required', 'assessment_in_progress', 'partially_approved', 'payment_pending', 'paid', 'closed'):
    api('PATCH', f'/api/insurance/claims/{cid}/status', json_body=1, data=json.dumps({'status': st, 'note': 'v50 smoke'}), headers=A)
chk(True, 'iç akış: inceleme → eksper → değerlendirme → kısmen onay → ödeme → kapandı')
clA = api('GET', '/api/insurance/portal/claims', headers=H1).json()
chk(clA['claims'][0]['status'] == 'closed' and clA['claims'][0]['insurerFileRef'] == 'SGK-2026-4455', 'acente hasar dosyasını görür (kapandı)')
badCl2 = api('PATCH', f'/api/insurance/portal/claims/{cid}', expect=400, json_body=1, data=json.dumps({'status': 'reported'}), headers=H1)
chk(badCl2.status_code == 400, 'acente kapalı dosyada durum değiştiremez')

s('FAZ I — İkinci talep: gönderilen teklifin geri çekilmesi (iç ONAYLAR)')
rfq2 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V50 Makine İhracat Sigortası', 'commodity': 'Sanayi Makinesi', 'hsCode': '8479.89', 'gtipVerified': False,
    'transportMode': 'road', 'incoterms': 'CPT', 'originPort': 'İstanbul', 'destPort': 'Bükreş',
    'cargoValue': 400000, 'currency': 'EUR', 'coverageRequested': 'ICC (A)', 'priority': 'normal'}), headers=A).json()
chk(rfq2.get('rfqNo') == 'EXM-INS-2026-000002', 'ikinci RFQ EXM-INS-2026-000002', str(rfq2.get('rfqNo')))
rid2 = rfq2['id']
api('POST', f'/api/insurance/rfqs/{rid2}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=A)
api('GET', f'/api/insurance/portal/rfqs/{rid2}', headers=H1)
api('POST', f'/api/insurance/portal/rfqs/{rid2}/accept', json_body=1, data='{}', headers=H1)
draft2 = api('POST', f'/api/insurance/portal/rfqs/{rid2}/quote-draft', json_body=1, data=json.dumps({
    'insurerCompany': 'V50 Sigorta A.Ş.', 'branch': 'inland_transit', 'insuredValue': 400000,
    'premiumRateBp': 40, 'rateSource': 'Karayolu tarife 2026', 'validUntil': '2027-02-15',
    'coverages': [{'name': 'ICC (A)', 'coverageLimit': 400000}]}), headers=H1).json()
chk(draft2.get('quoteNo') == 'EXM-INQ-2026-000002', 'ikinci teklif taslağı numaralandırma', str(draft2.get('quoteNo')))
q2 = draft2['id']
# gönderim reddi: geçmiş validUntil → QuoteValidated gelecek tarihi zorunlu kılar
api('PATCH', f'/api/insurance/portal/quotes/{q2}', json_body=1, data=json.dumps({'validUntil': '2020-01-01'}), headers=H1)
badSub = api('POST', f'/api/insurance/portal/quotes/{q2}/submit', expect=400, json_body=1, data='{}', headers=H1)
chk(badSub.status_code == 400 and 'geçerlilik' in badSub.text.lower(), 'geçmiş tarihli gönderim reddi (geçerlilik tarihi)', badSub.text[:120])
api('PATCH', f'/api/insurance/portal/quotes/{q2}', json_body=1, data=json.dumps({'validUntil': '2027-02-15'}), headers=H1)
api('POST', f'/api/insurance/portal/quotes/{q2}/submit', json_body=1, data='{}', headers=H1)
chk(True, 'ikinci teklif gönderildi')
api('POST', f'/api/insurance/portal/quotes/{q2}/withdraw-request', json_body=1, data=json.dumps({'reason': 'Prim oranı güncellenecek'}), headers=H1)
wd2 = api('POST', f'/api/insurance/quotes/{q2}/withdraw-decision', json_body=1, data=json.dumps({'approve': True}), headers=A).json()
chk(wd2.get('status') == 'withdrawn', 'iç birim geri çekmeyi ONAYLADI → teklif withdrawn (silinmez)')
qList = api('GET', '/api/insurance/quotes', headers=A).json()
chk(qList['total'] == 2, 'iç teklif listesi: 2 kayıt (geçmiş korunur)', str(qList['total']))
chk(any(x['status'] == 'withdrawn' and x['quoteNo'] == 'EXM-INQ-2026-000002' for x in qList['quotes']), 'withdrawn teklif listede')

s('FAZ J — Raporlar + asistanlar + belge izolasyonu')
dash = api('GET', '/api/insurance/dashboard', headers=A).json()
st = dash['stats']
chk('requestsTotal' in st and 'shipmentsInTransit' in st and 'claimsOpen' in st and 'policiesPreparation' in st, 'dashboard v50 sayaç alanları mevcut', json.dumps({k: st.get(k) for k in ('requestsTotal', 'requestsNew', 'quotesAwaiting', 'policiesPreparation', 'shipmentsInTransit', 'claimsOpen')}))
chk(st.get('policiesPreparation') == 0 and st.get('quotesSelected') == 1, 'dashboard sayaç değerleri tutarlı', json.dumps({k: st.get(k) for k in ('policiesPreparation', 'quotesSelected')}))
prem = dash.get('premiumByCurrency', [])
chk(any(p['currency'] == 'USD' and p['total'] == 70975 for p in prem), 'prim hacmi yalnız düzenlenen poliçeler (USD 709.75)', json.dumps(prem))
arq = api('GET', f'/api/insurance/assist/request/{rid}', headers=A).json()
chk(arq.get('completeness') == 100 and not arq['missing'], 'talep eksik alan asistanı: tamamlanma %100', json.dumps(arq))
apol = api('GET', f'/api/insurance/assist/policy/{pid}', headers=A).json()
chk(not [i for i in apol['issues'] if i['severity'] == 'error'], 'poliçe asistanı: hata yok', json.dumps(apol['issues']))
docsA = api('GET', '/api/insurance/portal/documents', headers=H1).json()
chk(len(docsA['documents']) >= 2, 'Belgelerim: acente belgeleri (talep paylaşılan + poliçe + zeyilname)', str(len(docsA['documents'])))
dl = api('GET', f"/api/insurance/documents/{docsA['documents'][0]['id']}/file", expect=None, headers=H1)
chk(dl.status_code == 200, 'acente belge indirme (storage/insurance/)', str(dl.status_code))
# izolasyon: acente2 kendi talebine bağlı olmayan belgeyi indiremez
dl2 = api('GET', f"/api/insurance/documents/{docsA['documents'][0]['id']}/file", expect=None, headers=H2)
chk(dl2.status_code == 404, 'belge izolasyonu: başka acente indiremez (404)', str(dl2.status_code))
# internal_notes sızıntısı: portal RFQ detayında internal notes yok
pd2 = api('GET', f'/api/insurance/portal/rfqs/{rid}', headers=H1)
chk('İÇ: müşteri Sipariş #77' not in pd2.text, 'iç not acente yüzeyinde YOK (internal_notes izolasyonu)')
audit = api('GET', '/api/insurance/audit?pageSize=100', headers=A).json()
acts = [e['action'] for e in audit['entries']]
for need in ('insurance.quote.submitted', 'insurance.policy.status_changed', 'insurance.shipment.created', 'insurance.endorsement.decided', 'insurance.claim.reported', 'insurance.document.uploaded'):
    chk(need in acts, f'denetim izi: {need}')
ov2 = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk(ov2.get('stats', {}).get('claimsOpen') == 0 and ov2['stats']['policiesActive'] >= 1, 'acente özet sayaçları (kapalı hasar 0, aktif poliçe ≥1)', json.dumps(ov2.get('stats')))

s('FAZ K — Bildirim + görev + takip asistanı (v51 FAZ A: master §6.3/§16/§19.4)')
# acente1 bildirimleri: rfq_sent + quote_selected + policy_instruction + ... beklentisi
n1 = api('GET', '/api/insurance/notifications?pageSize=100', headers=H1).json()
ev1 = [n['event'] for n in n1['notifications']]
chk(n1['unread'] >= 5 and 'rfq_sent' in ev1 and 'quote_selected' in ev1 and 'policy_instruction' in ev1 and 'claim_reported' in ev1, 'acente bildirim akışı (rfq_sent/quote_selected/policy_instruction/claim_reported)', json.dumps({'unread': n1['unread'], 'events': sorted(set(ev1))[:12]}))
chk(all(n['emailStatus'] == 'disabled' for n in n1['notifications']), 'e-posta kanalı: SMTP yapılandırmasız → disabled (varsayım yok)', json.dumps(sorted({n['emailStatus'] for n in n1['notifications']})))
# iç bildirimler: quote_submitted + endorsement_requested + shipment_updated + rfq_accepted + message
nA = api('GET', '/api/insurance/notifications?pageSize=100', headers=A).json()
evA = [n['event'] for n in nA['notifications']]
chk(nA['unread'] >= 5 and 'quote_submitted' in evA and 'rfq_accepted' in evA and 'endorsement_updated' in evA and 'policy_document_uploaded' in evA and 'shipment_updated' in evA, 'iç bildirim akışı (quote_submitted/rfq_accepted/endorsement_updated/policy_document_uploaded/shipment_updated)', json.dumps({'unread': nA['unread'], 'events': sorted(set(evA))[:12]}))
# izolasyon: acente2, acente1'in bildirimini okuyamaz
nid1 = next(n['id'] for n in n1['notifications'] if not n['readAt'])
iso = api('POST', f'/api/insurance/notifications/{nid1}/read', expect=None, json_body=1, data='{}', headers=H2)
chk(iso.status_code == 404, 'bildirim izolasyonu: başka acente okuyamaz (404)', str(iso.status_code))
# okundu işaretleme: sayı azalır
b0 = n1['unread']
api('POST', f'/api/insurance/notifications/{nid1}/read', json_body=1, data='{}', headers=H1)
n1b = api('GET', '/api/insurance/notifications?pageSize=100', headers=H1).json()
chk(n1b['unread'] == b0 - 1, 'okundu işaretleme: okunmadı sayısı azalır', f'{b0} → {n1b["unread"]}')
api('POST', '/api/insurance/notifications/read-all', json_body=1, data='{}', headers=H1)
n1c = api('GET', '/api/insurance/notifications?unread=1', headers=H1).json()
chk(n1c['unread'] == 0, 'read-all: acente okunmadı 0', str(n1c['unread']))
# §7.3 RFQ revizyon bildirimi: yeni RFQ + dağıtım + PATCH → acente rfq_updated
rfq3 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({'title': 'Mısır bulk test', 'commodity': 'Mısır', 'transportMode': 'sea', 'incoterms': 'FOB', 'cargoValue': 90000, 'currency': 'USD', 'coverageRequested': 'ICC (C)'}), headers=A).json()
api('POST', f'/api/insurance/rfqs/{rfq3["id"]}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=A)
api('PATCH', f'/api/insurance/rfqs/{rfq3["id"]}', json_body=1, data=json.dumps({'specialNotes': 'Yükleme penceresi değişti'}), headers=A)
n1d = api('GET', '/api/insurance/notifications?unread=1', headers=H1).json()
chk('rfq_updated' in [n['event'] for n in n1d['notifications']], 'RFQ kritik alan revizyonu → acente bildirimi (§7.3)', json.dumps([n['event'] for n in n1d['notifications']]))
# §15 acente mesajı → iç bildirim
api('POST', f'/api/insurance/portal/rfqs/{rid}/messages', json_body=1, data=json.dumps({'body': 'Navlun belgesi yarın eklenecek.'}), headers=H1)
nAb = api('GET', '/api/insurance/notifications?unread=1', headers=A).json()
chk('rfq_message' in [n['event'] for n in nAb['notifications']], 'acente mesajı → iç bildirim (§15)', json.dumps([n['event'] for n in nAb['notifications']][:8]))
# görev akışı: iç birim açar, sorumlu tamamlar
tk = api('POST', '/api/insurance/tasks', json_body=1, data=json.dumps({'title': 'Sertifika defteri kontrolü', 'assignedTo': 'ins_v50a', 'dueAt': '2027-01-15'}), headers=A).json()
chk(bool(tk.get('id')), 'görev açıldı (iç birim)', str(tk))
tkList = api('GET', '/api/insurance/tasks', headers=H1).json()
chk(any(x['id'] == tk['id'] and x['status'] == 'open' for x in tkList['tasks']), 'sorumlu görevi görür (open)', str(len(tkList['tasks'])))
api('PATCH', f'/api/insurance/tasks/{tk["id"]}', json_body=1, data=json.dumps({'status': 'done'}), headers=H1)
tkList2 = api('GET', '/api/insurance/tasks', headers=A).json()
chk(any(x['id'] == tk['id'] and x['status'] == 'done' for x in tkList2['tasks']), 'görev tamamlandı (done)', str(tkList2['total']))
# takip asistanı (§19.4): gerçek kayıttan türetme + uydurma yok
atr = api('GET', '/api/insurance/assist/tracking', headers=A).json()
chk(any(x['policyId'] == pid for x in atr['missingCertificates']), 'asistan: sertifikası eksik poliçeyi BULUR (gerçek kayıt)', json.dumps([x['policyNo'] for x in atr['missingCertificates']][:5]))
chk(not any(x['policyId'] == pid for x in atr['expiringPolicies']), 'asistan: 2027-01-31 bitiş 30 gün içinde DEĞİL (uydurma yok)', json.dumps([x['policyNo'] for x in atr['expiringPolicies']][:5]))
chk(len(atr['pendingEndorsements']) == 0 and len(atr['claimWaiting']) == 0, 'asistan: bekleyen zeyilname/açık hasar yok (kapandı)', json.dumps({'pe': len(atr['pendingEndorsements']), 'cw': len(atr['claimWaiting'])}))
chk('note' in atr and 'yetkili kullanıcı' in atr['note'], 'asistan notu: karar yetkili kullanıcıda (§19.5)', str(atr.get('note')))
# dashboard + portal özet: okunmadı sayaçları
dash2 = api('GET', '/api/insurance/dashboard', headers=A).json()
chk(dash2['stats'].get('unreadNotifications', 0) >= 1, 'dashboard: iç okunmadı bildirim sayacı', str(dash2['stats'].get('unreadNotifications')))
ov3 = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk(ov3['stats'].get('unreadNotifications', -1) == 2, 'portal özet: acente okunmadı = FAZ K yeni olayları (rfq3 sent + rfq_updated)', str(ov3['stats'].get('unreadNotifications')))

s('FAZ L — v52 FAZ B: named place/üretim ülkesi + branş filtre + atama notu + kırılım/önizleme + kaynak + sertifika defteri + filtreler')
# L1 — RFQ: transport 'other' + named place + üretim ülkesi
rfq4 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V52 Kale İhracat Sigortası (other mod)', 'commodity': 'Seramik Karo',
    'transportMode': 'other', 'incoterms': 'EXW', 'incotermsNamedPlace': 'Konya Organize Sanayi',
    'productionCountry': 'DE', 'originCountry': 'DE', 'originPort': 'Konya', 'destCountry': 'TR', 'destPort': 'Mersin',
    'cargoValue': 900000, 'currency': 'USD', 'coverageRequested': 'ICC (A)', 'priority': 'normal'}), headers=A).json()
chk(rfq4.get('rfqNo') == 'EXM-INS-2026-000004', 'dördüncü RFQ EXM-INS-2026-000004 (transport=other)', str(rfq4.get('rfqNo')))
rid4 = rfq4['id']
d4 = api('GET', f'/api/insurance/rfqs/{rid4}', headers=A).json()
chk(d4['rfq'].get('incotermsNamedPlace') == 'Konya Organize Sanayi' and d4['rfq'].get('productionCountry') == 'DE', 'named place + üretim ülkesi kalıcı kayıt (§5.2/§5.5)', json.dumps({k: d4['rfq'].get(k) for k in ('incotermsNamedPlace', 'productionCountry')}))
chk(d4['rfq'].get('transportMode') == 'other', "taşıma şekli 'other' kabul edildi (§5.3)", str(d4['rfq'].get('transportMode')))

# L2 — acente branş uzmanlığı + branş filtresi (§6.1)
api('PATCH', f"/api/insurance/agencies/{ag2['id']}", json_body=1, data=json.dumps({'branches': ['marine_cargo', 'war_risks']}), headers=A)
fl = api('GET', '/api/insurance/agencies?branch=war_risks', headers=A).json()
chk(any(a['id'] == ag2['id'] for a in fl['agencies']) and not any(a['id'] == ag1['id'] for a in fl['agencies']), 'branş filtresi: war_risks → yalnız acente2', json.dumps([a['name'] for a in fl['agencies']]))
fl2 = api('GET', '/api/insurance/agencies?branch=reefer_cargo', headers=A).json()
chk(not fl2['agencies'], 'branş filtresi: eşleşmeyen branşta boş liste (uydurma yok)', str(fl2['total']))

# L3 — dağıtım notu → acente görür; atama notu sonradan düzeltilir
sent4 = api('POST', f'/api/insurance/rfqs/{rid4}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']], 'note': 'İç not: müşteri sevk penceresi 15 Ocak'}), headers=A).json()
chk(sent4.get('sent') == 1, 'dağıtım + acente notu ile gönderildi', str(sent4))
pd4 = api('GET', f'/api/insurance/portal/rfqs/{rid4}', headers=H1).json()
chk(pd4['rfq'].get('assignmentNote') == 'İç not: müşteri sevk penceresi 15 Ocak', 'acente dağıtım notunu görür (assignment_note)', str(pd4['rfq'].get('assignmentNote')))
d4b = api('GET', f'/api/insurance/rfqs/{rid4}', headers=A).json()
aid4 = d4b['assignments'][0]['id']
api('PATCH', f'/api/insurance/rfqs/{rid4}/assignments/{aid4}', json_body=1, data=json.dumps({'note': 'Not düzeltmesi: sevk penceresi 20 Ocak'}), headers=A)
pd4b = api('GET', f'/api/insurance/portal/rfqs/{rid4}', headers=H1).json()
chk(pd4b['rfq'].get('assignmentNote') == 'Not düzeltmesi: sevk penceresi 20 Ocak', 'atama notu sonradan düzeltildi (PATCH assignments)', str(pd4b['rfq'].get('assignmentNote')))
badAsg = api('PATCH', f'/api/insurance/rfqs/{rid4}/assignments/{aid4}', expect=400, json_body=1, data=json.dumps({'status': 'active'}), headers=A)
chk(badAsg.status_code == 400 and 'expired/cancelled' in badAsg.text, "atama durumu yalnız expired/cancelled — 'active' reddedilir", badAsg.text[:100])

# L4 — teklif bedel kırılımı + canlı önizleme + satır istisnası (§8.2/§8.7)
api('POST', f'/api/insurance/portal/rfqs/{rid4}/accept', json_body=1, data='{}', headers=H1)
draft4 = api('POST', f'/api/insurance/portal/rfqs/{rid4}/quote-draft', json_body=1, data=json.dumps({
    'insurerCompany': 'V52 Sigorta A.Ş.', 'branch': 'marine_cargo', 'insuredValue': 8600000,
    'premiumRateBp': 40, 'taxBp': 150, 'chargesAmount': 7500, 'rateSource': 'V52 marine tarife teyidi',
    'validUntil': '2027-02-28', 'cargoValue': 8000000, 'freightValue': 500000, 'otherCharges': 100000, 'valuationRatioBp': 15000,
    'coverages': [{'name': 'ICC (A)', 'coverageLimit': 8600000, 'exclusions': 'Stevedore hataları hariç'}]}), headers=H1).json()
chk(draft4.get('quoteNo') == 'EXM-INQ-2026-000003', 'kırılımlı taslak EXM-INQ-2026-000003', str(draft4.get('quoteNo')))
q4 = draft4['id']
pv = api('GET', f'/api/insurance/portal/quotes/{q4}', headers=H1).json()
chk(pv['premium']['preview'] is True and pv['premium']['charges'] == 7500 and pv['premium']['gross'] == 42416, 'önizleme: canlı deterministik prim (net 34400 + vergi 516 + masraf 7500 = 42416)', json.dumps(pv['premium']))
chk(pv['quote']['valuationRatioBp'] == 15000 and pv['quote']['cargoValue'] == 8000000 and pv['quote']['freightValue'] == 500000, 'bedel kırılımı + değerleme oranı 15000bp (%150) önizlemede', json.dumps(pv['quote'].get('valuationRatioBp')))
chk(pv['coverages'][0]['exclusions'] == 'Stevedore hataları hariç', 'teminat satırı istisnası kayıtlı (§8.2)', str(pv['coverages'][0].get('exclusions')))
api('PATCH', f'/api/insurance/portal/quotes/{q4}', json_body=1, data=json.dumps({'cargoValue': 7000000}), headers=H1)
badBr = api('POST', f'/api/insurance/portal/quotes/{q4}/submit', expect=400, json_body=1, data='{}', headers=H1)
chk(badBr.status_code == 400 and 'kırılım' in badBr.text, 'tutarsız kırılımlı gönderim reddi (kırılım toplamı ≠ sigorta bedeli)', badBr.text[:120])
api('PATCH', f'/api/insurance/portal/quotes/{q4}', json_body=1, data=json.dumps({'cargoValue': 8000000}), headers=H1)
sub4 = api('POST', f'/api/insurance/portal/quotes/{q4}/submit', json_body=1, data='{}', headers=H1).json()
chk(sub4.get('premium', {}).get('gross') == 42416, 'tutarlı kırılımla gönderim: brüt 42416 USD', json.dumps(sub4.get('premium')))
qL = api('GET', '/api/insurance/quotes', headers=A).json()
qv = next(x for x in qL['quotes'] if x['id'] == q4)
vb = qv.get('valueBreakdown') or {}
chk(vb.get('cargoValue') == 8000000 and vb.get('freightValue') == 500000 and vb.get('otherCharges') == 100000 and vb.get('valuationRatioBp') == 15000, 'iç teklif listesi valueBreakdown kırılımı gösterir', json.dumps(vb))

# L5 — revizyon türü (§8.6) + mesaj etiketi
api('POST', f'/api/insurance/quotes/{q4}/revise-request', json_body=1, data=json.dumps({'type': 'extra_document', 'note': 'Navlun faturası yükleyin.'}), headers=A)
pd4c = api('GET', f'/api/insurance/portal/rfqs/{rid4}', headers=H1).json()
chk(any('[Revizyon talebi — Ek belge isteniyor — EXM-INQ-2026-000003]' in m['body'] for m in pd4c['messages']), 'revizyon talebi tür etiketli mesaj (acente görür)', json.dumps([m['body'][:60] for m in pd4c['messages'][-2:]]))
qL2 = api('GET', '/api/insurance/quotes', headers=A).json()
qv2 = next(x for x in qL2['quotes'] if x['id'] == q4)
chk(qv2.get('revisionRequestType') == 'extra_document', 'teklifte revision_request_type kayıtlı', str(qv2.get('revisionRequestType')))

# L6 — acente zeyilname talebi + kaynak gösterimi (§12.2 çözümü)
endA = api('POST', f'/api/insurance/portal/policies/{pid}/endorsements', json_body=1, data=json.dumps({'type': 'value', 'reason': 'Sigorta bedeli kırılımına göre güncellenecek', 'extraPremium': 3000}), headers=H1).json()
chk(endA.get('endorsementNo') == 'EXM-IND-2026-000002', 'acente zeyilname talebi EXM-IND-2026-000002', str(endA.get('endorsementNo')))
enL = api('GET', '/api/insurance/endorsements', headers=A).json()
eA = next(e for e in enL['endorsements'] if e['id'] == endA['id'])
eI = next(e for e in enL['endorsements'] if e['id'] == eid)
chk(eA.get('requestedSource') == 'agency' and eA.get('requestedSourceLabel') == 'Acente', 'zeyilname kaynak: acente talebi olarak işaretli', json.dumps({k: eA.get(k) for k in ('requestedSource', 'requestedSourceLabel')}))
chk(eI.get('requestedSource') == 'internal' and eI.get('requestedSourceLabel') == 'EXIMERA', 'zeyilname kaynak: FAZ G EXIMERA talebi korunur', json.dumps({k: eI.get(k) for k in ('requestedSource', 'requestedSourceLabel')}))

# L7 — sertifika defteri (§10.3/§22.1): izolasyon + belgesiz karar reddi + onay akışı
isoCert = api('POST', f'/api/insurance/portal/policies/{pid}/certificates', expect=404, json_body=1, data=json.dumps({}), headers=H2)
chk(isoCert.status_code == 404, 'sertifika izolasyonu: başka acente poliçesinde açamaz (404)', str(isoCert.status_code))
certL2 = api('GET', '/api/insurance/certificates', expect=403, headers=H2)
chk(certL2.status_code == 403, 'sertifika listesi: iç uç acenteye kapalı (403)', str(certL2.status_code))
isoPc = api('GET', '/api/insurance/portal/certificates', headers=H2).json()
chk(isoPc.get('total') == 0 and not isoPc.get('certificates'), 'sertifika izolasyonu: acente2 listesi boş', json.dumps(isoPc))
cert = api('POST', f'/api/insurance/portal/policies/{pid}/certificates', json_body=1, data=json.dumps({'shipmentRef': 'EXM-SH-2026-900123'}), headers=H1).json()
chk(cert.get('certNo') == 'EXM-ICRT-2026-000001', 'sertifika no EXM-ICRT-2026-000001 (status pending)', str(cert.get('certNo')))
cid4 = cert['id']
badCd = api('PATCH', f'/api/insurance/certificates/{cid4}', expect=400, json_body=1, data=json.dumps({'status': 'approved'}), headers=A)
chk(badCd.status_code == 400 and 'Belge yüklenmeden' in badCd.text, 'belgesiz sertifika kararı reddedilir (uydurma yok)', badCd.text[:100])
cdoc = api('POST', f'/api/insurance/portal/certificates/{cid4}/documents', headers={**H1, 'x-upload-ticket': upload_ticket(H1, 'certificate')},
           files={'file': ('konşimento-sertifika.pdf', io.BytesIO(PDF), 'application/pdf')},
           data={'title': 'Sertifika belgesi (acente yükleme)'}).json()
chk(bool(cdoc.get('docId')), 'acente sertifika belgesi yükledi (share=1, category=certificate)', str(cdoc))
decC = api('PATCH', f'/api/insurance/certificates/{cid4}', json_body=1, data=json.dumps({'status': 'approved', 'reviewNote': 'Konşimento tutarlı — onaylandı'}), headers=A).json()
chk(decC.get('status') == 'approved', 'EXIMERA sertifikayı onayladı', json.dumps(decC))
certP = api('GET', '/api/insurance/portal/certificates', headers=H1).json()
c0 = next(c for c in certP['certificates'] if c['id'] == cid4)
chk(c0['status'] == 'approved' and c0['statusLabel'] == 'Onaylandı' and bool(c0['docId']), 'acente sertifikasını onaylı + belgeli görür', json.dumps({k: c0.get(k) for k in ('status', 'statusLabel', 'docId')}))
certA = api('GET', '/api/insurance/certificates', headers=A).json()
chk(any(c['id'] == cid4 and c['agencyName'] for c in certA['certificates']), 'iç sertifika defterinde acente ismiyle kayıt', str(certA['total']))
atr2 = api('GET', '/api/insurance/assist/tracking', headers=A).json()
chk(not any(x['policyId'] == pid for x in atr2['missingCertificates']), 'asistan: onaylı sertifika artık eksik listede DEĞİL (gerçek kayıttan türetme)', json.dumps([x['policyNo'] for x in atr2['missingCertificates']][:5]))

# L8 — portal liste filtreleri (§6.2) + overview stats2
pf1 = api('GET', '/api/insurance/portal/rfqs?transportMode=other', headers=H1).json()
chk(any(r['id'] == rid4 for r in pf1['rfqs']) and not any(r['id'] == rid for r in pf1['rfqs']), 'portal filtre transportMode=other', json.dumps([r['rfqNo'] for r in pf1['rfqs']][:5]))
pf2 = api('GET', '/api/insurance/portal/rfqs?country=BR', headers=H1).json()
chk(any(r['id'] == rid for r in pf2['rfqs']) and not any(r['id'] == rid4 for r in pf2['rfqs']), 'portal filtre country (menşe BR)', json.dumps([r['rfqNo'] for r in pf2['rfqs']][:5]))
pf3 = api('GET', '/api/insurance/portal/rfqs?dateFrom=2099-01-01', headers=H1).json()
chk(pf3.get('total', 0) == 0 and not pf3.get('rfqs'), 'portal filtre dateFrom gelecek tarihte boş', str(pf3.get('total')))
ov4 = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk('docsRejected' in ov4.get('stats', {}) and 'certificatesPending' in ov4.get('stats', {}), 'portal özet stats2: docsRejected + certificatesPending', json.dumps({k: ov4['stats'].get(k) for k in ('docsRejected', 'certificatesPending')}))

# L9 — denetim izi: yeni olaylar
acts2 = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
for need in ('insurance.certificate.created', 'insurance.certificate.document_uploaded', 'insurance.certificate.decided',
             'insurance.endorsement.agency_requested', 'insurance.assignment.updated', 'insurance.quote.revision_requested'):
    chk(need in acts2, f'denetim izi: {need}')

# L10 — atama sonlandırma: expired → RFQ durumu da expired; declined atama güncellenemez
rfq5 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V52 Atama sonlandırma testi', 'commodity': 'Fındık', 'transportMode': 'road',
    'incoterms': 'CPT', 'cargoValue': 250000, 'currency': 'USD', 'coverageRequested': 'ICC (B)'}), headers=A).json()
chk(rfq5.get('rfqNo') == 'EXM-INS-2026-000005', 'beşinci RFQ EXM-INS-2026-000005', str(rfq5.get('rfqNo')))
rid5 = rfq5['id']
api('POST', f'/api/insurance/rfqs/{rid5}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id'], ag2['id']]}), headers=A)
d5 = api('GET', f'/api/insurance/rfqs/{rid5}', headers=A).json()
aid5 = next(a['id'] for a in d5['assignments'] if a['agencyId'] == ag1['id'])
api('PATCH', f'/api/insurance/rfqs/{rid5}/assignments/{aid5}', json_body=1, data=json.dumps({'status': 'expired'}), headers=A)
d5b = api('GET', f'/api/insurance/rfqs/{rid5}', headers=A).json()
asg5 = next(a for a in d5b['assignments'] if a['id'] == aid5)
chk(asg5['status'] == 'expired' and d5b['rfq']['status'] == 'expired', 'atama expired → RFQ durumu da expired (aktif teklif yokken)', json.dumps({'atama': asg5['status'], 'rfq': d5b['rfq']['status']}))
aid5b = next(a['id'] for a in d5b['assignments'] if a['agencyId'] == ag2['id'])
api('POST', f'/api/insurance/portal/rfqs/{rid5}/decline', json_body=1, data=json.dumps({'reason': 'Test reddi'}), headers=H2)
badDec2 = api('PATCH', f'/api/insurance/rfqs/{rid5}/assignments/{aid5b}', expect=400, json_body=1, data=json.dumps({'status': 'expired'}), headers=A)
chk(badDec2.status_code == 400 and 'Reddedilmiş' in badDec2.text, 'reddedilmiş atama güncellenemez (400)', badDec2.text[:100])

s('FAZ M — v53 FAZ C: rate limit + idempotency + upload biletleri + MFA/passkey + self-service + raporlar')
# M1 — oturum TTL göstergesi (replay koruması: token expiry zaten platform katmanında)
me1 = api('GET', '/api/insurance/me', headers=H1).json()
chk(bool(me1.get('sessionExpiresAt')) and me1['sessionExpiresAt'] > 0, '/me sessionExpiresAt TTL göstergesi (token TTL — §21)', str(me1.get('sessionExpiresAt')))

# M2 — upload biletleri: bilet yok → 401; çöp bilet → 401
noTk = api('POST', f'/api/insurance/portal/policies/{pid}/documents', expect=401, headers=H1,
           files={'file': ('biletsiz.pdf', io.BytesIO(PDF), 'application/pdf')}, data={'title': 'Biletsiz yükleme'})
chk(noTk.status_code == 401 and 'bileti' in noTk.text, 'biletli yükleme zorunlu — bilet yok 401 (§21 signed akış)', noTk.text[:80])
badTk = api('POST', f'/api/insurance/portal/policies/{pid}/documents', expect=401, headers={**H1, 'x-upload-ticket': 'coope.çöp'},
            files={'file': ('çöp.pdf', io.BytesIO(PDF), 'application/pdf')}, data={'title': 'Geçersiz bilet'})
chk(badTk.status_code == 401 and 'imza' in badTk.text, 'çöp bilet imza doğrulaması 401', badTk.text[:80])
# amaç uyuşmazlığı: policy amacıyla alınan bilet endorsement ucu reddedilir
wrongTk = api('POST', f'/api/insurance/portal/endorsements/{eid}/documents', expect=401, headers={**H1, 'x-upload-ticket': upload_ticket(H1, 'policy')},
              files={'file': ('yanlis-amaç.pdf', io.BytesIO(PDF), 'application/pdf')}, data={'title': 'Yanlış amaç'})
chk(wrongTk.status_code == 401 and 'amacı' in wrongTk.text, 'bilet amacı uçla uyuşmaz → 401', wrongTk.text[:80])

# M3 — idempotency: rfq send (aynı key → aynı sonuç; farklı body → 409)
rfq6 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V53 İdempotency send testi', 'commodity': 'Pamuk', 'transportMode': 'road',
    'incoterms': 'CPT', 'cargoValue': 180000, 'currency': 'USD', 'coverageRequested': 'ICC (B)'}), headers=A).json()
chk(rfq6.get('rfqNo') == 'EXM-INS-2026-000006', 'altıncı RFQ EXM-INS-2026-000006', str(rfq6.get('rfqNo')))
rid6 = rfq6['id']
sendHdr = {**A, 'Idempotency-Key': 'v53-smoke-send-01'}
send1 = api('POST', f'/api/insurance/rfqs/{rid6}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=sendHdr).json()
chk(send1.get('sent') == 1, 'idempotent send: ilk çağrı sent=1', json.dumps(send1))
send2 = api('POST', f'/api/insurance/rfqs/{rid6}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=sendHdr).json()
chk(send2.get('sent') == 1 and api('POST', f'/api/insurance/rfqs/{rid6}/send', expect=None, json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=sendHdr).headers.get('Idempotent-Replay') == 'true', 'idempotent send: replay aynı sonuç + Idempotent-Replay başlığı', json.dumps(send2))
d6 = api('GET', f'/api/insurance/rfqs/{rid6}', headers=A).json()
chk(len(d6['assignments']) == 1, 'idempotent send: çift atama oluşmaz (1 atama)', str(len(d6['assignments'])))
send3 = api('POST', f'/api/insurance/rfqs/{rid6}/send', expect=409, json_body=1, data=json.dumps({'agencyIds': [ag1['id'], ag2['id']]}), headers=sendHdr)
chk(send3.status_code == 409, 'idempotent send: aynı key farklı gövde → 409', send3.text[:80])

# M4 — idempotency: quote submit (rfq3 boş — FAZ K'da teklif verilmemişti)
api('POST', f'/api/insurance/portal/rfqs/{rfq3["id"]}/accept', json_body=1, data='{}', headers=H1)
draft3 = api('POST', f'/api/insurance/portal/rfqs/{rfq3["id"]}/quote-draft', json_body=1, data=json.dumps({
    'insurerCompany': 'V53 Sigorta A.Ş.', 'branch': 'marine_cargo', 'insuredValue': 90000,
    'premiumRateBp': 20, 'taxBp': 150, 'chargesAmount': 500, 'rateSource': 'V53 smoke tarife', 'validUntil': '2027-03-31',
    'coverages': [{'name': 'ICC (C)', 'coverageLimit': 90000}]}), headers=H1).json()
chk(draft3.get('quoteNo') == 'EXM-INQ-2026-000004', 'rfq3 taslak EXM-INQ-2026-000004', str(draft3.get('quoteNo')))
qTotal0 = api('GET', '/api/insurance/quotes', headers=A).json()['total']
subHdr = {**H1, 'Idempotency-Key': 'v53-smoke-submit-01'}
sub1 = api('POST', f'/api/insurance/portal/quotes/{draft3["id"]}/submit', json_body=1, data='{}', headers=subHdr).json()
sub2r = api('POST', f'/api/insurance/portal/quotes/{draft3["id"]}/submit', json_body=1, data='{}', headers=subHdr)
sub2 = sub2r.json()
chk(sub2r.headers.get('Idempotent-Replay') == 'true' and sub2.get('premium', {}).get('gross') == sub1.get('premium', {}).get('gross'), 'idempotent submit: replay aynı prim döner (double-submit tek kayıt)', json.dumps({'g1': sub1.get('premium'), 'g2': sub2.get('premium')}))
qTotal1 = api('GET', '/api/insurance/quotes', headers=A).json()['total']
chk(qTotal1 == qTotal0, 'idempotent submit: replay yeni teklif kaydı EKLEMEZ (kayıt sayısı sabit)', f'{qTotal0} → {qTotal1}')

# M5 — idempotency: claim create
qTotal2 = api('GET', '/api/insurance/quotes', headers=A).json()['total']
clHdr = {**A, 'Idempotency-Key': 'v53-smoke-claim-01'}
cl1 = api('POST', f'/api/insurance/policies/{pid}/claims', json_body=1, data=json.dumps({'claimDate': '2026-12-29', 'shipmentRef': 'EXM-SH-2026-900123', 'description': 'Kısmi rutubet hasarı (idempotency testi)', 'estimatedAmount': 120000, 'currency': 'USD'}), headers=clHdr).json()
chk(cl1.get('claimNo') == 'EXM-INC-2026-000002', 'idempotent claim: EXM-INC-2026-000002', str(cl1.get('claimNo')))
cl2r = api('POST', f'/api/insurance/policies/{pid}/claims', json_body=1, data=json.dumps({'claimDate': '2026-12-29', 'shipmentRef': 'EXM-SH-2026-900123', 'description': 'Kısmi rutubet hasarı (idempotency testi)', 'estimatedAmount': 120000, 'currency': 'USD'}), headers=clHdr)
chk(cl2r.headers.get('Idempotent-Replay') == 'true' and cl2r.json().get('claimNo') == cl1.get('claimNo'), 'idempotent claim: replay aynı dosya no (çift dosya açılmaz)', cl2r.text[:100])

# M6 — rate limit: temiz kullanıcıyla 31 mesaj → 429 + Retry-After + audit
rlUser = f"ins_v50rl{__import__('random').randint(1000, 9999)}"
rlu = api('POST', f"/api/insurance/agencies/{ag1['id']}/users", json_body=1, data=json.dumps({'username': rlUser, 'password': 'V50Parola!z', 'role': 'ins_agency_specialist'}), headers=A).json()
chk(bool(rlu.get('id')), 'rate-limit test kullanıcısı oluşturuldu', str(rlu))
tRL = login(rlUser, 'V50Parola!z')
HRL = {'Authorization': f'Bearer {tRL}', 'x-auth-token': tRL}
got429 = None
for i in range(1, 33):
    rr = api('POST', f'/api/insurance/portal/rfqs/{rid}/messages', expect=None, json_body=1, data=json.dumps({'body': f'Rate limit testi {i}'}), headers=HRL)
    if rr.status_code == 429:
        got429 = rr
        break
chk(got429 is not None and got429.status_code == 429 and bool(got429.headers.get('Retry-After')), 'rate limit: mesaj limiti aşımı 429 + Retry-After (§21)', f'{i}. istek: {got429.status_code if got429 else "yok"}')
chk(got429 is not None and 'Çok fazla istek' in got429.text, 'rate limit: Türkçe 429 mesajı (dakikada limit etiketi)', got429.text[:80] if got429 else '')

# M7 — MFA/passkey: platform passkey uçları insurance oturumuyla çalışır + acente zorunluluk bayrağı
pkL = api('GET', '/api/portal/passkey', headers=H1).json()
chk(isinstance(pkL.get('passkeys'), list), 'passkey listesi: platform paylaşımlı uç insurance oturumuyla (§21)', json.dumps(pkL.get('passkeys')))
pkO = api('POST', '/api/portal/passkey/register-options', json_body=1, data='{}', headers=H1).json()
chk(bool(pkO.get('challengeId')) and bool(pkO.get('options', {}).get('challenge')), 'passkey kayıt options: challenge üretildi', json.dumps({'challengeId': pkO.get('challengeId')}))
pkBad = api('POST', '/api/portal/passkey/register-verify', expect=400, json_body=1, data=json.dumps({'challengeId': pkO.get('challengeId'), 'credential': {'foo': 'bar'}}), headers=H1)
chk(pkBad.status_code == 400, 'passkey kayıt doğrulama: geçersiz credential 400', pkBad.text[:80])
api('PATCH', f"/api/insurance/agencies/{ag1['id']}", json_body=1, data=json.dumps({'mfaRequired': True}), headers=A)
me2 = api('GET', '/api/insurance/me', headers=H1).json()
chk(me2.get('mfaEnrollmentRequired') is True, 'acente MFA zorunlu bayrağı → /me mfaEnrollmentRequired=true (passkey yokken)', str(me2.get('mfaEnrollmentRequired')))
api('PATCH', f"/api/insurance/agencies/{ag1['id']}", json_body=1, data=json.dumps({'mfaRequired': False}), headers=A)
me3 = api('GET', '/api/insurance/me', headers=H1).json()
chk(me3.get('mfaEnrollmentRequired') is False, 'MFA bayrağı kapalı → mfaEnrollmentRequired=false (passkey\'siz giriş default açık)', str(me3.get('mfaEnrollmentRequired')))

# M8 — self-service: profil / kullanıcılar / mesaj kutusu / tercih mute
prof = api('GET', '/api/insurance/portal/profile', headers=H1).json()
chk(prof.get('agency', {}).get('name') and isinstance(prof.get('users'), list) and len(prof['users']) >= 2 and 'id' in prof['users'][0], 'self-service profil: acente + kullanıcı listesi (id dahil)', json.dumps({'agency': prof.get('agency', {}).get('name'), 'users': len(prof.get('users', []))}))
api('PATCH', '/api/insurance/portal/profile', json_body=1, data=json.dumps({'city': 'İstanbul/Merkez', 'phone': '+90 212 000 0000'}), headers=H1)
prof2 = api('GET', '/api/insurance/portal/profile', headers=H1).json()
chk(prof2['agency'].get('city') == 'İstanbul/Merkez', 'self-service profil: iletişim alanı güncellendi', str(prof2['agency'].get('city')))
badProf = api('PATCH', '/api/insurance/portal/profile', expect=403, json_body=1, data=json.dumps({'city': 'x'}), headers=H2)
chk(badProf.status_code == 403, 'self-service profil: Policy uzmanı düzenleyemez (403)', str(badProf.status_code))
ssUser = f"ins_v50ss{__import__('random').randint(1000, 9999)}"
inv = api('POST', '/api/insurance/portal/users', json_body=1, data=json.dumps({'username': ssUser, 'password': 'V50Parola!w', 'role': 'ins_agency_claims', 'email': 'ss@test.local'}), headers=H1).json()
chk(bool(inv.get('id')), 'self-service kullanıcı daveti (Agency Admin)', str(inv))
prof3 = api('GET', '/api/insurance/portal/profile', headers=H1).json()
uid_ss = next((u['id'] for u in prof3['users'] if u['username'] == ssUser), '')
chk(bool(uid_ss) and next((u for u in prof3['users'] if u['username'] == ssUser), {}).get('role') == 'ins_agency_claims', 'davet edilen kullanıcı listede (rol claims)', str(uid_ss[:8]))
selfOff = api('PATCH', f"/api/insurance/portal/users/{prof3['users'][0]['id']}", expect=400, json_body=1, data=json.dumps({'active': False}), headers=H1)
chk(selfOff.status_code == 400 and 'Kendi hesabınızı' in selfOff.text, 'self-service: kendi hesabı devre dışı bırakılamaz (400)', selfOff.text[:80])
badDec = api('PATCH', f'/api/insurance/portal/users/{uid_ss}', expect=403, json_body=1, data=json.dumps({'active': False}), headers=H2)
chk(badDec.status_code == 403, 'self-service izolasyon: Claims uzmanı kullanıcı yönetemez (403)', str(badDec.status_code))
api('PATCH', f'/api/insurance/portal/users/{uid_ss}', json_body=1, data=json.dumps({'password': 'V50Parola!w2'}), headers=H1)
chk(True, 'self-service: davetli kullanıcıya parola sıfırlama (audit self_updated)')
msgBox = api('GET', '/api/insurance/portal/messages', headers=H1).json()
chk(msgBox.get('total', 0) >= 1, 'birleşik mesaj kutusu: acente mesajları listelenir (§15/§22.2)', str(msgBox.get('total')))
api('PATCH', '/api/insurance/portal/prefs', json_body=1, data=json.dumps({'mutedEvents': ['rfq_sent']}), headers=H1)
rfq7 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({'title': 'V53 mute testi', 'commodity': 'Fındık', 'transportMode': 'road', 'cargoValue': 100000, 'currency': 'USD'}), headers=A).json()
api('POST', f'/api/insurance/rfqs/{rfq7["id"]}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers=A)
nMute = api('GET', '/api/insurance/notifications?unread=1', headers=H1).json()
newSent = [n for n in nMute['notifications'] if n.get('entityId') == rfq7['id'] and n['event'] == 'rfq_sent']
chk(not newSent, 'bildirim tercihi: mute edilen rfq_sent yeni talep için hedefe düşmedi (§17)', json.dumps([n['event'] for n in nMute['notifications']][:6]))
api('PATCH', '/api/insurance/portal/prefs', json_body=1, data=json.dumps({'mutedEvents': []}), headers=H1)
pf3 = api('GET', '/api/insurance/portal/rfqs?transportMode=road', headers=H1).json()
chk(any(r['id'] == rfq7['id'] for r in pf3['rfqs']), 'portal liste filtre zaten çalışır (road)', str(pf3.get('total')))

# M9 — raporlar: gerçek kayıttan türetme + CSV/XLSX
rep1 = api('GET', '/api/insurance/portal/reports', headers=H1).json()
chk(any(p['currency'] == 'USD' and p['total'] == 70975 for p in rep1['premiumByCurrency']), 'rapor prim hacmi: USD 70975 (cent→major; yalnız düzenlenen poliçe)', json.dumps(rep1['premiumByCurrency']))
chk(rep1['quotes']['submitted'] >= 2 and isinstance(rep1['quotes']['winRatePct'], int), 'rapor teklif istatistiği: gönderim + winRate', json.dumps(rep1['quotes']))
chk(rep1['shipmentsInTransit'] >= 1, 'rapor yoldaki sevkiyat ≥1 (loading dahil)', str(rep1['shipmentsInTransit']))
chk(any(c['status'] == 'approved' for c in rep1['certificates']), 'rapor sertifikalar: onaylı ≥1', json.dumps(rep1['certificates']))
repCsv = api('GET', '/api/insurance/portal/reports?format=csv', headers=H1)
chk(repCsv.status_code == 200 and 'text/csv' in repCsv.headers.get('Content-Type', '') and 'Poliçe No' in repCsv.text, 'rapor CSV export (Türkçe güvenli, BOM)', repCsv.headers.get('Content-Type', ''))
repXlsx = api('GET', '/api/insurance/portal/reports?format=xlsx', headers=H1)
chk(repXlsx.status_code == 200 and 'spreadsheetml' in repXlsx.headers.get('Content-Type', ''), 'rapor Excel (xlsx) export', repXlsx.headers.get('Content-Type', ''))

# M10 — tracking ek filtreler (§18.5) + sevkiyat filtreleri
trF = api('GET', '/api/insurance/tracking?insurer=V50', headers=A).json()
chk(any(r['requestId'] == rid for r in trF['rows']), 'tracking filtre insurer=V50 → satır var', str(trF.get('total')))
trE = api('GET', '/api/insurance/tracking?insurer=V53YokÖyleBirSigortacı', headers=A).json()
chk(not trE['rows'], 'tracking filtre olmayan sigortacı → boş (uydurma yok)', str(trE.get('total')))
trM = api('GET', '/api/insurance/tracking?transportMode=sea', headers=A).json()
chk(any(r['requestId'] == rid for r in trM['rows']) and not any(r['requestId'] == rid2 for r in trM['rows']), 'tracking filtre transportMode=sea (road talebi dışlanır)', json.dumps([r['rfqNo'] for r in trM['rows']][:5]))
shF = api('GET', '/api/insurance/portal/shipments?insurer=V50', headers=H1).json()
chk(len(shF['shipments']) >= 1, 'portal sevkiyat filtre insurer', str(len(shF['shipments'])))
shM = api('GET', '/api/insurance/portal/shipments?transportMode=air', headers=H1).json()
chk(not shM['shipments'], 'portal sevkiyat filtre air → boş', str(len(shM['shipments'])))
shS = api('GET', '/api/insurance/portal/shipments?insuranceStatus=closed', headers=H1).json()
chk(any(x['id'] == sid for x in shS['shipments']), 'portal sevkiyat filtre insurance_status=closed (hasar kapanışı sonrası gerçek değer)', str(len(shS['shipments'])))

# M11 — denetim izi: rate_limited + self_service olayları
acts3 = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
for need in ('insurance.rate_limited', 'insurance.agency.self_updated', 'insurance.agency.user.self_created', 'insurance.agency.user.self_updated'):
    chk(need in acts3, f'denetim izi: {need}')

s('FAZ N — v54 FAZ D: Core entegrasyon sözleşmesi (HMAC+replay+idempotency) + kuyruk + mock adapter')
# N1 — ayarlar: admin-only + varsayılanlar
nSet0 = api('GET', '/api/insurance/integration/settings', headers=A).json()
chk(nSet0.get('mode') == 'mock' and nSet0.get('enabled') is False, 'entegrasyon varsayılan: mock + kapalı (uydurma yok)', json.dumps(nSet0))
badNs = api('GET', '/api/insurance/integration/settings', expect=403, headers=H1)
chk(badNs.status_code == 403, 'entegrasyon ayarları acenteye kapalı (403 — settings sadece admin)', str(badNs.status_code))
badNw = api('PATCH', '/api/insurance/integration/settings', expect=403, json_body=1, data=json.dumps({'enabled': True}), headers=H1)
chk(badNw.status_code == 403, 'entegrasyon ayar yazımı acenteye kapalı (403)', str(badNw.status_code))
# N2 — sır tanımla + rotate (yeni sır bir kez döner; API yüzeyi maskeli)
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'secret': 'v54-smoke-integration-secret-01', 'enabled': True, 'mode': 'mock', 'maxAttempts': 2}), headers=A)
sec1 = api('POST', '/api/insurance/integration/secret/rotate', json_body=1, data='{}', headers=A).json()
chk(bool(sec1.get('secret')) and len(sec1.get('secret', '')) >= 20, 'sır rotate: yeni sır yalnız bu yanıtta döner', f"len {len(sec1.get('secret', ''))}")
st1 = api('GET', '/api/insurance/integration/settings', headers=A).json()
chk(bool(st1.get('secretMasked')) and sec1['secret'][:4] in st1['secretMasked'] and sec1['secret'] not in st1['secretMasked'], 'sır API yüzeyinde maskeli (tam değer asla dönmez)', str(st1.get('secretMasked')))
SECRET = sec1['secret']

def core_sign(raw: str, t_ms=None):
    import hmac as _hm, hashlib as _hl
    tt = str(t_ms if t_ms is not None else int(time.time() * 1000))
    return f't={tt},v1=' + _hm.new(SECRET.encode(), f"{tt}.{raw}".encode(), _hl.sha256).hexdigest()

# N3 — imza: yanlış → 401; replay penceresi dışı → 401; geçerli → işlenir; tekrar → dedupe
raw1 = json.dumps({'eventId': 'core-evt-0001', 'type': 'core.ping', 'occurredAt': '2026-12-20T17:00:00Z', 'payload': {'note': 'bağlantı testi'}}, ensure_ascii=False, separators=(',', ':'))
rN1 = api('POST', '/api/insurance/integration/inbound', expect=None, json_body=1, data=raw1, headers={'x-ins-signature': 't=123,v1=' + '0' * 64})
chk(rN1.status_code == 401, 'webhook: yanlış imza → 401 (§24.14)', str(rN1.status_code))
rN2 = api('POST', '/api/insurance/integration/inbound', expect=None, json_body=1, data=raw1, headers={'x-ins-signature': core_sign(raw1, int(time.time() * 1000) - 10 * 60 * 1000)})
chk(rN2.status_code == 401, 'webhook: replay penceresi dışı timestamp → 401', str(rN2.status_code))
rN3 = api('POST', '/api/insurance/integration/inbound', json_body=1, data=raw1, headers={'x-ins-signature': core_sign(raw1)}).json()
chk(rN3.get('ok') is True and rN3.get('inboxStatus') == 'processed', 'webhook: geçerli imza + core.ping işlendi (inbox→job→processed)', json.dumps({'inboxStatus': rN3.get('inboxStatus'), 'jobs': rN3.get('jobs')}))
rN4 = api('POST', '/api/insurance/integration/inbound', json_body=1, data=raw1, headers={'x-ins-signature': core_sign(raw1)}).json()
chk(rN4.get('deduped') is True, 'webhook: aynı event_id tekrar → dedupe (idempotent işleme)', json.dumps(rN4))
ibN = api('GET', '/api/insurance/integration/inbox', headers=A).json()
chk(sum(1 for x in ibN['inbox'] if x['eventId'] == 'core-evt-0001') == 1, 'inbox: dedupe sonrası tek kayıt', str(len(ibN['inbox'])))
# N4 — shipment.updated → sevkiyat olayı + Core'a ack (inbox→iş→outbox)
raw2 = json.dumps({'eventId': 'core-evt-0002', 'type': 'shipment.updated', 'occurredAt': '2026-12-20T17:10:00Z', 'payload': {'shipmentRef': 'EXM-SH-2026-900123', 'shipmentStatus': 'in_transit', 'event': 'departed', 'note': 'Core: gemi hareket etti'}}, ensure_ascii=False, separators=(',', ':'))
rN5 = api('POST', '/api/insurance/integration/inbound', json_body=1, data=raw2, headers={'x-ins-signature': core_sign(raw2)}).json()
chk(rN5.get('inboxStatus') == 'processed' and 'sevkiyat olayı işlendi' in str(rN5.get('inboxNote')), 'shipment.updated: sevkiyata olay işlendi + ack kuyruğa', str(rN5.get('inboxNote')))
trRowsN = api('GET', '/api/insurance/tracking', headers=A).json()
chk(any(x['shipmentRef'] == 'EXM-SH-2026-900123' and x['shipmentStatus'] == 'in_transit' for x in trRowsN['rows']), "Core sevkiyat durumu güncellendi (shipment_status=in_transit; sigorta durumu AYRI — §11.2)", json.dumps({'shipmentStatus': 'in_transit'}))
obN = api('GET', '/api/insurance/integration/outbox', headers=A).json()
ackN = next((x for x in obN['outbox'] if x['eventType'] == 'shipment.insurance_ack'), None)
chk(ackN is not None and ackN['status'] == 'sent', 'outbox ack: mock adapter teslim etti (inbox→iş→outbox zinciri)', json.dumps({'status': ackN['status'] if ackN else None}))
raw3 = json.dumps({'eventId': 'core-evt-0003', 'type': 'unknown.kind', 'payload': {}}, ensure_ascii=False, separators=(',', ':'))
rN6 = api('POST', '/api/insurance/integration/inbound', json_body=1, data=raw3, headers={'x-ins-signature': core_sign(raw3)}).json()
chk(rN6.get('inboxStatus') == 'ignored', 'desteklenmeyen olay türü: ignored (sessiz uydurma yok)', str(rN6.get('inboxStatus')))
# N5 — outbound kancalar: FAZ M submit + FAZ A-G olayları mock teslimle gönderildi
obSentN = api('GET', '/api/insurance/integration/outbox?status=sent', headers=A).json()
chk(any(x['eventType'] == 'quote.submitted' for x in obSentN['outbox']), "outbound kanca: quote.submitted Core'a teslim (mock)", json.dumps(sorted({x['eventType'] for x in obSentN['outbox']})[:8]))
chk(any(x['eventType'] == 'policy.issued' for x in obSentN['outbox']), 'outbound kanca: policy.issued teslim', '')
chk(any(x['eventType'] == 'claim.reported' for x in obSentN['outbox']), 'outbound kanca: claim.reported teslim', '')
# N6 — canlı mod: erişilemez Core → retry (backoff) → dead-letter → requeue recovery
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'mode': 'live', 'coreUrl': 'http://127.0.0.1:59999'}), headers=A)
api('POST', '/api/insurance/integration/test-dispatch', json_body=1, data=json.dumps({'note': 'canlı hata testi'}), headers=A)
runN1 = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data='{}', headers=A).json()
chk(runN1.get('retried', 0) >= 1, 'canlı mod erişilemez Core: 1. deneme başarısız → backoff retry', json.dumps(runN1))
time.sleep(3)
runN2 = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data='{}', headers=A).json()
chk(runN2.get('dead', 0) >= 1, 'maks deneme (2) aşımı → dead-letter', json.dumps(runN2))
obDeadN = api('GET', '/api/insurance/integration/outbox?status=dead', headers=A).json()
deadN = next((x for x in obDeadN['outbox'] if x['eventType'] == 'integration.test'), None)
chk(deadN is not None, 'outbox: dead olay listede (kayıp yok)', json.dumps({'eventType': deadN['eventType'] if deadN else None}))
rqN = api('POST', f"/api/insurance/integration/outbox/{deadN['id']}/requeue", json_body=1, data='{}', headers=A).json()
chk(rqN.get('ok') is True and bool(rqN.get('jobId')), 'dead olay yeniden kuyruğa alındı (recovery)', json.dumps(rqN))
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'mode': 'mock'}), headers=A)
runN3 = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data='{}', headers=A).json()
chk(runN3.get('done', 0) >= 1, 'mock moda dönüş: kuyruktaki olay teslim edildi', json.dumps(runN3))
obSentN2 = api('GET', '/api/insurance/integration/outbox?status=sent', headers=A).json()
chk(any(x['id'] == deadN['id'] for x in obSentN2['outbox']), 'requeue→teslim zinciri tamam (sent)', deadN['id'][:8])
# N7 — api_events günlüğü + overview
evN = api('GET', '/api/insurance/integration/events', headers=A).json()
dirsN = {e['direction'] for e in evN['events']}
chk('inbound' in dirsN and 'outbound' in dirsN, 'api_events: gelen + giden günlüğü', json.dumps(sorted(dirsN)))
chk(any(e['statusCode'] == 401 for e in evN['events']), 'api_events: başarısız imza girişleri günlükte', '401 kaydı var')
ovN = api('GET', '/api/insurance/integration/overview', headers=A).json()
chk(ovN.get('settings', {}).get('hasSecret') is True and bool(ovN.get('lastOutbound')), 'overview: ayar özeti + son giden teslim', json.dumps({'mode': ovN['settings']['mode'], 'lastOutbound': (ovN.get('lastOutbound') or {}).get('eventType')}))
# N8 — test sonrası temiz durum: kapalı + mock
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'enabled': False, 'mode': 'mock'}), headers=A)
stN = api('GET', '/api/insurance/integration/settings', headers=A).json()
chk(stN.get('enabled') is False and stN.get('mode') == 'mock', 'test sonrası: entegrasyon kapalı + mock (temiz teslim durumu)', json.dumps({'enabled': stN['enabled'], 'mode': stN['mode']}))
# N9 — denetim izi
actsN = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
for need in ('insurance.integration.inbound_received', 'insurance.integration.settings_updated', 'insurance.integration.secret_rotated', 'insurance.integration.jobs_run', 'insurance.integration.outbox_requeued', 'insurance.integration.test_dispatched'):
    chk(need in actsN, f'denetim izi: {need}')

s('FAZ O — v55 FAZ E: Tenant izolasyon matrisi + SEO (noindex/robots)')
print('  — Matris: her satır başka kiracının kaydına erişim denemesidir —')
rO1 = api('GET', f'/api/insurance/portal/rfqs/{rid2}', expect=None, headers=H2)
chk(rO1.status_code == 404, '[matris] RFQ detay: acente2 → acente1 talebi → 404', str(rO1.status_code))
rO2 = api('GET', f'/api/insurance/portal/quotes/{q1}', expect=None, headers=H2)
chk(rO2.status_code == 404, '[matris] Teklif detay: acente2 → acente1 teklifi → 404', str(rO2.status_code))
rO3 = api('GET', f'/api/insurance/portal/policies/{pid}', expect=None, headers=H2)
chk(rO3.status_code == 404, '[matris] Poliçe detay: acente2 → acente1 poliçesi → 404', str(rO3.status_code))
clO = api('GET', '/api/insurance/portal/claims', headers=H2).json()
chk(clO['total'] == 0 and not any(x['id'] == cid for x in clO['claims']), '[matris] Hasar listesi: acente2 listesinde acente1 hasarı YOK', str(clO['total']))
shO = api('GET', '/api/insurance/portal/shipments', headers=H2).json()
chk(not any('EXM-SH-2026-900123' in json.dumps(x) for x in shO['shipments']), '[matris] Sevkiyat listesi: acente2 → acente1 sevkiyatı YOK', str(shO.get('total')))
tkO = api('GET', '/api/insurance/tasks', headers=H2).json()
chk(not any(x['id'] == tk['id'] for x in tkO['tasks']), '[matris] Görev listesi: acente2 → ins_v50a görevi YOK', str(tkO['total']))
rO4 = api('PATCH', f"/api/insurance/tasks/{tk['id']}", expect=None, json_body=1, data=json.dumps({'status': 'done'}), headers=H2)
chk(rO4.status_code == 404, '[matris] Görev güncelleme: acente2 → başkasının görevi → 404', str(rO4.status_code))
docO = api('GET', '/api/insurance/portal/documents', headers=H1).json()
docOid = docO['documents'][0]['id']
rO5 = api('GET', f'/api/insurance/documents/{docOid}/file', expect=None, headers=H2)
chk(rO5.status_code == 404, '[matris] Belge dosyası: acente2 → acente1 belgesi → 404', str(rO5.status_code))
rO6 = api('GET', f'/api/insurance/documents/{docOid}/file', expect=None, headers=A)
chk(rO6.status_code == 200, '[matris] Belge dosyası: İÇ birim → 200 (yetkili taraf)', str(rO6.status_code))
rO7 = api('POST', '/api/insurance/agencies', expect=None, json_body=1, data=json.dumps({'name': 'Yasak'}), headers=H2)
chk(rO7.status_code == 403, '[matris] Acente → acente yönetimi → 403', str(rO7.status_code))
rO8 = api('POST', '/api/insurance/rfqs', expect=None, json_body=1, data='{}', headers=H1)
chk(rO8.status_code == 403, '[matris] Acente → talep oluşturma → 403', str(rO8.status_code))
rO9 = api('GET', '/api/insurance/audit', expect=None, headers=H2)
chk(rO9.status_code == 403, '[matris] Acente → denetim izi → 403', str(rO9.status_code))
rO10 = api('GET', '/api/insurance/integration/settings', expect=None, headers=H1)
chk(rO10.status_code == 403, '[matris] Acente → Core entegrasyon ayarları → 403', str(rO10.status_code))
rO11 = api('GET', '/api/insurance/portal/rfqs', expect=None, headers=A)
chk(rO11.status_code == 403, '[matris] İç birim → portal uçları → 403', str(rO11.status_code))
rO12 = api('POST', f'/api/insurance/portal/rfqs/{rid2}/quote-draft', expect=None, json_body=1, data='{}', headers=A)
chk(rO12.status_code == 403, '[matris] İç birim → teklif taslağı → 403', str(rO12.status_code))
seo1 = api('GET', '/giris', expect=None)
chk('noindex' in seo1.headers.get('X-Robots-Tag', ''), 'SEO: /giris X-Robots-Tag noindex', str(seo1.headers.get('X-Robots-Tag')))
seo2 = api('GET', '/portal', expect=None)
chk('noindex' in seo2.headers.get('X-Robots-Tag', ''), 'SEO: /portal noindex (tüm portal rotaları)', str(seo2.headers.get('X-Robots-Tag')))
seo3 = api('GET', '/', expect=None)
chk('noindex' in seo3.headers.get('X-Robots-Tag', ''), 'SEO: kök rota noindex (catch-all)', str(seo3.headers.get('X-Robots-Tag')))
seo4 = api('GET', '/robots.txt', expect=None)
chk('Disallow: /' in seo4.text, 'SEO: robots.txt tüm robotlara kapalı (Disallow: /)', seo4.text.replace(chr(10), ' | ')[:70])

s('FAZ P — v56 FAZ F: Yenileme (revizyon) akışı — poliçeden RFQ türetme (§2 adım 11)')
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'enabled': True, 'mode': 'mock'}), headers=A)
# P1 — acente yenileme başlatamaz (talep oluşturma İÇ karar — kural 3/12)
pP1 = api('POST', f'/api/insurance/policies/{pid}/renew', expect=None, json_body=1, data='{}', headers=H1)
chk(pP1.status_code == 403, 'acente → poliçeden talep türetme → 403 (iç birim kararı)', str(pP1.status_code))
# P2 — türetme: kaynak RFQ verileri kopyalanır + yeni dönem başlangıcı = poliçe bitişi
rn1 = api('POST', f'/api/insurance/policies/{pid}/renew', json_body=1, data='{}', headers=A).json()
chk(rn1.get('rfqNo') == 'EXM-INS-2026-000008' and rn1.get('policyNo') == 'EXM-INP-2026-000001', 'yenileme RFQ türetildi (EXM-INS-2026-000008; kaynak poliçe bağlanır)', json.dumps(rn1))
rid7 = rn1['id']
rnD = api('GET', f'/api/insurance/rfqs/{rid7}', headers=A).json()
rf7 = rnD['rfq']
chk('Yenileme (EXM-INP-2026-000001)' in rf7['title'], 'başlık: kaynak başlık + Yenileme + poliçe no', rf7['title'])
chk(rf7.get('commodity') == 'Soya Fasulyesi (Bulk)' and rf7.get('hsCode') == '1201.90' and rf7.get('cargoValue') == 1250000000, 'kaynak RFQ verileri kopyalı (emtia + GTİP + mal bedeli)', json.dumps({k: rf7.get(k) for k in ('commodity', 'hsCode', 'cargoValue')}))
chk(rf7.get('voyageStart') == '2027-01-31' and rf7.get('renewedFrom') == pid, 'yeni dönem başlangıcı = poliçe bitişi (2027-01-31) + renewed_from bağlantısı', json.dumps({'voyageStart': rf7.get('voyageStart'), 'renewedFrom': rf7.get('renewedFrom')}))
# P3 — açık yenileme varken ikinci türetme → 409 (tek açık talep)
pP3 = api('POST', f'/api/insurance/policies/{pid}/renew', expect=None, json_body=1, data='{}', headers=A)
chk(pP3.status_code == 409 and pP3.json().get('existingRfqNo') == 'EXM-INS-2026-000008', 'açık yenileme varken ikinci türetme → 409', str(pP3.status_code))
# P4 — renewal durum sorgusu
rnSt = api('GET', f'/api/insurance/policies/{pid}/renewal', headers=A).json()
chk(rnSt.get('openRenewal', {}).get('rfqNo') == 'EXM-INS-2026-000008', 'renewal durumu: açık yenileme sorgulanır', json.dumps(rnSt.get('openRenewal')))
# P5 — türetilen talep normal akışa girer (dağıtım)
api('POST', f'/api/insurance/rfqs/{rid7}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers={**A, 'Idempotency-Key': 'v56-smoke-renew-send-01'})
d7 = api('GET', f'/api/insurance/rfqs/{rid7}', headers=A).json()
chk(d7['rfq']['status'] == 'sent', 'türetilen talep acenteye dağıtıldı (sent)', d7['rfq']['status'])
# P6 — yenileme talebi kapandıktan sonra yeniden türetme serbest
api('PATCH', f'/api/insurance/rfqs/{rid7}', json_body=1, data=json.dumps({'status': 'under_evaluation'}), headers=A)
api('PATCH', f'/api/insurance/rfqs/{rid7}', json_body=1, data=json.dumps({'status': 'closed'}), headers=A)
rn2 = api('POST', f'/api/insurance/policies/{pid}/renew', json_body=1, data='{}', headers=A).json()
chk(rn2.get('rfqNo') == 'EXM-INS-2026-000009', 'kapanan yenileme sonrası yeni türetme serbest (EXM-INS-2026-000009)', str(rn2.get('rfqNo')))
# P7 — denetim izi + Core kanca (outbox; mock teslim için kuyruk çalıştır)
runP = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data='{}', headers=A).json()
chk(runP.get('done', 0) >= 1, 'kuyruk çalıştırıldı (mock teslim)', json.dumps(runP))
actsP = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
chk('insurance.policy.renewed' in actsP, 'denetim izi: insurance.policy.renewed')
obP = api('GET', '/api/insurance/integration/outbox?status=sent', headers=A).json()
chk(any(x['eventType'] == 'request.renewed' for x in obP['outbox']), "Core kanca: request.renewed Core'a bildirildi (FAZ D zinciri)", json.dumps(sorted({x['eventType'] for x in obP['outbox']})[:8]))
# P8 — temiz teslim durumu (kapalı + mock)
api('PATCH', '/api/insurance/integration/settings', json_body=1, data=json.dumps({'enabled': False, 'mode': 'mock'}), headers=A)
stP = api('GET', '/api/insurance/integration/settings', headers=A).json()
chk(stP.get('enabled') is False and stP.get('mode') == 'mock', 'FAZ P sonrası: entegrasyon kapalı + mock (temiz durum)', json.dumps({'enabled': stP['enabled'], 'mode': stP['mode']}))

s('FAZ G — v57: çok kalemli RFQ (§20 items) + harç ayrı kalem (§8.3) + kural tabanlı ayrıştırma (§14.3)')
# R1 — çok kalemli RFQ: başlık bedeli kalemlerin TOPLAMINDAN (aritmetik — uydurma yok)
rfqM = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V57 Çok Kalemli İhracat', 'commodity': 'Karma Emtia', 'transportMode': 'sea', 'incoterms': 'CIF',
    'originPort': 'İzmir', 'destPort': 'Karaköy', 'currency': 'USD', 'coverageRequested': 'ICC (A)',
    'items': [
        {'commodity': 'Zeytinyağı', 'hsCode': '1509.20', 'quantity': 1200, 'unit': 'MT', 'cargoValue': 12000000},
        {'commodity': 'Makine Parçası', 'hsCode': '8479.89', 'quantity': 40, 'unit': 'KOLI', 'cargoValue': 8000000},
        {'commodity': 'Kuru Meyve', 'hsCode': '0813.50', 'quantity': 300, 'unit': 'MT', 'cargoValue': 5000000},
    ]}), headers=A).json()
chk(rfqM.get('rfqNo') == 'EXM-INS-2026-000010' and rfqM.get('itemCount') == 3, 'çok kalemli RFQ: 3 kalem (EXM-INS-2026-000010)', json.dumps(rfqM))
ridM = rfqM['id']
dM = api('GET', f'/api/insurance/rfqs/{ridM}', headers=A).json()
chk(len(dM['items']) == 3 and dM['rfq']['cargoValue'] == 2500000000, 'başlık mal bedeli = kalem toplamı (25000000; aritmetik)', json.dumps({'cargoValue': dM['rfq']['cargoValue'], 'items': len(dM['items'])}))
chk(dM['items'][0]['commodity'] == 'Zeytinyağı' and dM['items'][0]['hsCode'] == '1509.20' and dM['items'][0]['cargoValue'] == 1200000000, 'kalem satırı alanları (emtia + GTİP + bedel)', json.dumps(dM['items'][0]))
api('POST', f'/api/insurance/rfqs/{ridM}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers={**A, 'Idempotency-Key': 'v57-smoke-items-send-01'})
pM = api('GET', f'/api/insurance/portal/rfqs/{ridM}', headers=H1).json()
chk(len(pM['items']) == 3, 'portal: acente kendi talebinin kalemlerini görür', str(len(pM['items'])))
pM2 = api('GET', f'/api/insurance/portal/rfqs/{ridM}', expect=None, headers=H2)
chk(pM2.status_code == 404, 'portal izolasyon: atanmamış acente kalem listesine erişemez (404)', str(pM2.status_code))
# R2 — tutarlılık: başlık bedeli ≠ kalem toplamı → 400 (sessiz düzeltme yok)
rM2 = api('POST', '/api/insurance/rfqs', expect=None, json_body=1, data=json.dumps({
    'title': 'Uyuşmazlık testi', 'commodity': 'X', 'transportMode': 'sea', 'currency': 'USD',
    'cargoValue': 999999, 'items': [{'commodity': 'A', 'cargoValue': 200000}, {'commodity': 'B', 'cargoValue': 100000}]}), headers=A)
chk(rM2.status_code == 400 and 'uyuşmuyor' in rM2.json().get('error', ''), 'mal bedeli ≠ kalem toplamı → 400 (§5.3 — uydurma yok)', str(rM2.status_code))
# R3 — kalem değişimi (replace-all) + yenilemede kalem kopyası
api('PATCH', f'/api/insurance/rfqs/{rid}', json_body=1, data=json.dumps({'items': [
    {'commodity': 'Soya Fasulyesi (Bulk)', 'hsCode': '1201.90', 'quantity': 20000, 'unit': 'MT', 'cargoValue': 10000000},
    {'commodity': 'Ayçiçek Yağı', 'hsCode': '1512.11', 'quantity': 5000, 'unit': 'MT', 'cargoValue': 2500000}]}), headers=A)
dR3 = api('GET', f'/api/insurance/rfqs/{rid}', headers=A).json()
chk(len(dR3['items']) == 2 and dR3['items'][1]['commodity'] == 'Ayçiçek Yağı', 'kalem değişimi: replace-all (2 kalem)', str(len(dR3['items'])))
api('POST', f"/api/insurance/rfqs/{rn2['id']}/send", json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers={**A, 'Idempotency-Key': 'v57-smoke-close-send-01'})
api('PATCH', f"/api/insurance/rfqs/{rn2['id']}", json_body=1, data=json.dumps({'status': 'under_evaluation'}), headers=A)
api('PATCH', f"/api/insurance/rfqs/{rn2['id']}", json_body=1, data=json.dumps({'status': 'closed'}), headers=A)
rnM = api('POST', f'/api/insurance/policies/{pid}/renew', json_body=1, data='{}', headers=A).json()
chk(rnM.get('rfqNo') == 'EXM-INS-2026-000011', 'yenileme: kapanan talep sonrası yeni türetim (000011)', str(rnM.get('rfqNo')))
dRN = api('GET', f"/api/insurance/rfqs/{rnM['id']}", headers=A).json()
chk(len(dRN['items']) == 2 and dRN['items'][0]['commodity'] == 'Soya Fasulyesi (Bulk)', 'yenileme: kaynak talebin KALEMLERİ de kopyalanır', str(len(dRN['items'])))
# R4 — harç ayrı kalem (§8.3: vergi/harç/masraf üçlüsü; gross = net + vergi + harç + masraf)
rfq8 = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V57 Harç Testi', 'commodity': 'Fındık', 'hsCode': '0802.22', 'transportMode': 'road',
    'originPort': 'Giresun', 'destPort': 'Varşova', 'cargoValue': 400000, 'currency': 'USD', 'coverageRequested': 'ICC (A)'}), headers=A).json()
chk(rfq8.get('rfqNo') == 'EXM-INS-2026-000012', 'harç test talebi (EXM-INS-2026-000012)', str(rfq8.get('rfqNo')))
rid8 = rfq8['id']
api('POST', f'/api/insurance/rfqs/{rid8}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers={**A, 'Idempotency-Key': 'v57-smoke-harc-send-01'})
api('GET', f'/api/insurance/portal/rfqs/{rid8}', headers=H1)
api('POST', f'/api/insurance/portal/rfqs/{rid8}/accept', json_body=1, data='{}', headers=H1)
q8 = api('POST', f'/api/insurance/portal/rfqs/{rid8}/quote-draft', json_body=1, data=json.dumps({
    'insurerCompany': 'V57 Sigorta A.Ş.', 'branch': 'marine_cargo', 'insuredValue': 400000,
    'premiumRateBp': 40, 'rateSource': 'V57 karayolu tarife', 'dutyAmount': 500, 'chargesAmount': 250,
    'validUntil': '2027-06-30', 'coverages': [{'name': 'ICC (A)', 'coverageLimit': 400000}]}), headers=H1).json()
chk(q8.get('status') == 'draft' and bool(q8.get('id')), 'taslak kaydedildi (draft — prim gönderimde deterministik hesaplanır)', json.dumps({'status': q8.get('status'), 'id': bool(q8.get('id'))}))
sub8 = api('POST', f"/api/insurance/portal/quotes/{q8['id']}/submit", json_body=1, data='{}', headers={**H1, 'Idempotency-Key': 'v57-smoke-harc-submit-01'}).json()
chk(sub8.get('premium', {}).get('duty') == 500 and sub8['premium']['charges'] == 250 and sub8['premium']['gross'] == 2350, 'gönderim: gross = net 1600 + vergi 0 + harç 500 + masraf 250 = 2350 (§8.3 üçlü ayrı)', json.dumps(sub8.get('premium')))
d8 = api('GET', f'/api/insurance/rfqs/{rid8}', headers=A).json()
chk(d8['quotes'][0].get('dutyAmount') == 500 and d8['quotes'][0]['grossPremium'] == 2350, 'karşılaştırma: dutyAmount + gross serileştiricide', json.dumps({'duty': d8['quotes'][0].get('dutyAmount'), 'gross': d8['quotes'][0]['grossPremium']}))
api('POST', f"/api/insurance/quotes/{q8['id']}/select", json_body=1, data='{}', headers=A)
pol8 = api('POST', '/api/insurance/policies', json_body=1, data=json.dumps({'quoteId': q8['id'], 'startDate': '2027-01-05', 'endDate': '2027-12-31'}), headers=A).json()
pid8 = pol8['id']
pd8 = api('GET', f'/api/insurance/policies/{pid8}', headers=A).json()
chk(pd8['policy'].get('dutyAmount') == 500, 'poliçe: harç tekliften kopyalanır (ayrı kalem)', json.dumps(pd8['policy'].get('dutyAmount')))
# R5 — kural tabanlı ayrıştırma (§14.3): PDF metin katmanı → ÖNERİ (asla otomatik yazmaz)
_pdf_stream = (
    'BT\n'
    '(Sigorta Sirketi: V50 Sigorta A.S.) Tj\n'
    '(Policy No: POL-2026-8877) Tj\n'
    '(Sigorta Bedeli: USD 1,250,000.00) Tj\n'
    '(Baslangic Tarihi: 01.01.2027) Tj\n'
    '(Bitis Tarihi: 31.12.2027) Tj\n'
    '(Teminat: ICC A + War Risks) Tj\n'
    'ET\n')
PDF_OCR = ('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n2 0 obj<</Length ' + str(len(_pdf_stream)) + '>>stream\n' + _pdf_stream + 'endstream endobj\ntrailer<<>>\n%%EOF').encode('latin-1')
docOCR = api('POST', f'/api/insurance/rfqs/{rid8}/documents', headers={**A, 'x-upload-ticket': upload_ticket(A, 'rfq')},
             files={'file': ('police-belgesi.pdf', io.BytesIO(PDF_OCR), 'application/pdf')},
             data={'category': 'policy', 'title': 'V57 Sigortacı Poliçe Belgesi', 'shareWithAgency': '1'}).json()
chk(bool(docOCR.get('id')), 'ayrıştırma test belgesi yüklendi (metin katmanlı PDF)', str(docOCR.get('id')))
pr1 = api('POST', f"/api/insurance/documents/{docOCR['id']}/parse", json_body=1, data='{}', headers=A).json()
sg = {x['field']: x['value'] for x in pr1.get('suggestions', [])}
chk(pr1.get('parsed') is True and pr1.get('textChars', 0) > 50, 'ayrıştırma: PDF metin katmanı okundu (kural tabanlı, LLM yok)', json.dumps({'parsed': pr1.get('parsed'), 'textChars': pr1.get('textChars')}))
chk(sg.get('policyNo') == 'POL-2026-8877' and sg.get('currency') == 'USD', 'öneriler: poliçe no + para birimi (§14.3)', json.dumps({'policyNo': sg.get('policyNo'), 'currency': sg.get('currency')}))
chk(sg.get('insuredValue') == '1,250,000.00' and sg.get('endDate') == '31.12.2027', 'öneriler: sigorta bedeli + bitiş tarihi', json.dumps({'bedel': sg.get('insuredValue'), 'bitiş': sg.get('endDate')}))
chk('ICC (A)' in sg.get('coverageRequested', '') and 'WAR RISKS' in sg.get('coverageRequested', ''), 'öneriler: teminat (ICC A + War Risks)', sg.get('coverageRequested'))
chk(bool(pr1.get('note')) and 'kullanıcı' in pr1['note'], 'yanıt notu: öneri KULLANICI ONAYINA tabi (otomatik yazım yok)', pr1['note'][:60])
dAfter = api('GET', f'/api/insurance/rfqs/{rid8}', headers=A).json()
chk(dAfter['rfq']['title'] == 'V57 Harç Testi' and not dAfter['rfq'].get('voyageEnd'), 'ayrıştırma HİÇBİR alanı otomatik yazmadı (talep değişmedi)', json.dumps({'title': dAfter['rfq']['title']}))
docIMG = api('POST', f'/api/insurance/rfqs/{rid8}/documents', headers={**A, 'x-upload-ticket': upload_ticket(A, 'rfq')},
             files={'file': ('taranmis.png', io.BytesIO(PNG), 'image/png')},
             data={'category': 'policy', 'title': 'V57 Taranmış Görsel', 'shareWithAgency': '1'}).json()
pr2 = api('POST', f"/api/insurance/documents/{docIMG['id']}/parse", json_body=1, data='{}', headers=A).json()
chk(pr2.get('parsed') is False and bool(pr2.get('reason')), 'görsel/taranmış belge: dürüst "okunamadı" yanıtı (uydurma yok)', json.dumps({'parsed': pr2.get('parsed'), 'reason': (pr2.get('reason') or '')[:50]}))
# R6 — denetim izi
actsR = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
chk('insurance.document.parsed' in actsR, 'denetim izi: insurance.document.parsed')

s('FAZ S — v58 FAZ H: admin Raporlar + Belgeler + Sistem Ayarları (§18/§22.2)')
# S1 — rapor: yapı + acente 403
repS = api('GET', '/api/insurance/reports', headers=A).json()
chk(repS.get('quotes', {}).get('submitted', 0) >= 2 and 'winRatePct' in repS['quotes'], 'admin rapor: teklif özeti + winRate', json.dumps(repS.get('quotes', {k: repS['quotes'][k] for k in ('submitted', 'selected', 'winRatePct')})))
chk(len(repS.get('agencyPerformance', [])) == 2 and repS['agencyPerformance'][0]['submitted'] >= 2, 'acente performansı: 2 acente + teklif sayıları', json.dumps([{k: a[k] for k in ('agencyName', 'submitted', 'selected', 'policies')} for a in repS['agencyPerformance']]))
chk(any(p['status'] == 'active' or p['status'] == 'endorsed' for p in repS.get('policies', [])), 'poliçe kırılımı (aktif/zeyilnameli)', json.dumps(repS.get('policies')))
rS1 = api('GET', '/api/insurance/reports', expect=None, headers=H1)
chk(rS1.status_code == 403, 'rapor: acente → 403 (admin yüzeyi)', str(rS1.status_code))
# S2 — export: CSV + XLSX + acente 403
csvS = api('GET', '/api/insurance/reports?format=csv', expect=None, headers=A)
chk(csvS.status_code == 200 and 'Acente;Gönderilen Teklif' in csvS.text and 'V50 Deniz Sigorta Acentesi' in csvS.text, 'admin CSV export: başlık + acente satırları', csvS.text.split(chr(10))[0][:60])
xlsxS = api('GET', '/api/insurance/reports?format=xlsx', expect=None, headers=A)
chk(xlsxS.status_code == 200 and xlsxS.content[:2] == b'PK' and len(xlsxS.content) > 2000, 'admin XLSX export: geçerli OOXML (PK + Özet sheet)', f'{len(xlsxS.content)} bytes')
rS2 = api('GET', '/api/insurance/reports?format=csv', expect=None, headers=H2)
chk(rS2.status_code == 403, 'admin export: acente → 403', str(rS2.status_code))
# S3 — belgeler: liste + filtreler + acente 403
docsS = api('GET', '/api/insurance/documents', headers=A).json()
chk(docsS.get('total', 0) >= 6 and all(('rfqNo' in d or 'policyNo' in d) for d in docsS['documents']), 'admin belge listesi: tüm belgeler + bağlı kayıt no', json.dumps({'total': docsS.get('total')}))
docsF = api('GET', '/api/insurance/documents?category=policy', headers=A).json()
chk(docsF['total'] >= 1 and all(d['category'] == 'policy' for d in docsF['documents']), 'belge filtresi: kategori=policy', json.dumps({'total': docsF['total']}))
docsQ = api('GET', '/api/insurance/documents?q=V57', headers=A).json()
chk(docsQ['total'] == 2 and any(d['title'] == 'V57 Sigortacı Poliçe Belgesi' for d in docsQ['documents']), 'belge arama: başlıkta V57 → 2 kayıt (OCR pdf + görsel)', json.dumps({'total': docsQ['total']}))
docsK = api('GET', '/api/insurance/documents?kind=standalone', headers=A).json()
chk(docsK['total'] == 0, 'belge filtresi: bağımsız (ilgisiz) belge yok — her belge bir varlığa bağlı (§14)', json.dumps({'total': docsK['total']}))
rS3 = api('GET', '/api/insurance/documents', expect=None, headers=H2)
chk(rS3.status_code == 403, 'admin belgeler: acente → 403 (kendi Belgelerim ucu ayrı)', str(rS3.status_code))
# S4 — sistem ayarları: smtp + seriler + entegrasyon özeti + acente 403
sysS = api('GET', '/api/insurance/system-info', headers=A).json()
chk(sysS.get('smtp', {}).get('enabled') is False, 'sistem: SMTP durumu salt-okunur raporlanır (sandboxta devre dışı)', json.dumps(sysS.get('smtp')))
chk(len(sysS.get('series', [])) == 6 and sysS['series'][0]['nextNo'] == 'EXM-INS-2026-000013', 'numara serileri: 6 seri + sıradaki EXM-INS-2026-000013 (deterministik)', json.dumps(sysS.get('series'))[:150])
chk(sysS.get('integration', {}).get('mode') == 'mock' and sysS['integration']['enabled'] is False, 'sistem: entegrasyon özeti (mock + kapalı — FAZ G sonrası temiz durum)', json.dumps(sysS.get('integration')))
chk(sysS.get('counts', {}).get('schemaVersion') == 9, 'sistem: şema sürümü v9 görünür', json.dumps(sysS.get('counts')))
rS4 = api('GET', '/api/insurance/system-info', expect=None, headers=H1)
chk(rS4.status_code == 403, 'sistem ayarları: acente → 403', str(rS4.status_code))

s('FAZ T — v59 FAZ I: atama sweep (expired/cancelled) + görüntüleme bildirimi + durum zaman çizelgesi + docsMissing')
# T1 (I1) — deadline geçmiş RFQ: jobs/run sweep → rfq expired + atama expired + sayaç
rfqX = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V59 Süresi Geçen Talep', 'commodity': 'Test Emtia', 'transportMode': 'sea', 'currency': 'USD',
    'coverageRequested': 'ICC (C)', 'quoteDeadline': '2026-12-19'}), headers=A).json()
chk(rfqX.get('rfqNo') == 'EXM-INS-2026-000013', 'deadline testi talebi (EXM-INS-2026-000013; son tarih dün)', json.dumps(rfqX))
ridX = rfqX['id']
api('POST', f'/api/insurance/rfqs/{ridX}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id'], ag2['id']]}), headers={**A, 'Idempotency-Key': 'v59-smoke-sweep-send-01'})
runX = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data='{}', headers=A).json()
chk(runX.get('expiredRfqs', 0) >= 1 and runX.get('expiredAssignments', 0) >= 2, 'sweep: deadline geçti → rfq expired + 2 açık atama expired', json.dumps({k: runX.get(k) for k in ('expiredRfqs', 'expiredAssignments')}))
dX = api('GET', f'/api/insurance/rfqs/{ridX}', headers=A).json()
chk(dX['rfq']['status'] == 'expired', 'RFQ otomatik expired (sent → expired)', dX['rfq']['status'])
dashX = api('GET', '/api/insurance/dashboard', headers=A).json()
chk(dashX['stats'].get('assignmentsExpired', 0) >= 2, 'dashboard: assignmentsExpired sayacı', str(dashX['stats'].get('assignmentsExpired')))
# T2 (I3) — expired geçişi zaman çizelgesinde (created + expired)
hX = api('GET', f'/api/insurance/rfqs/{ridX}/history', headers=A).json()
chk(hX['total'] >= 2 and hX['history'][0]['toStatus'] == 'draft' and hX['history'][-1]['toStatus'] == 'expired', 'zaman çizelgesi: draft doğum + expired geçişi (sistem aktörü)', json.dumps([{k: x[k] for k in ('fromStatus', 'toStatus', 'actor')} for x in hX['history']]))
chk('son tarihi geçti' in str(hX['history'][-1].get('note')), 'expired kaydında otomatik kapanış notu', str(hX['history'][-1].get('note')))
# T3 (I1) — iptal: açık atamalar cancelled + acente bildirimi
rfqC = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V59 İptal Testi', 'commodity': 'Test İptal', 'transportMode': 'road', 'currency': 'USD'}), headers=A).json()
ridC = rfqC['id']
api('POST', f'/api/insurance/rfqs/{ridC}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id'], ag2['id']]}), headers={**A, 'Idempotency-Key': 'v59-smoke-cancel-send-01'})
canC = api('POST', f'/api/insurance/rfqs/{ridC}/cancel', json_body=1, data='{}', headers=A).json()
chk(canC.get('cancelledAssignments') == 2, 'talep iptali: 2 açık atama cancelled (§6.2)', json.dumps(canC))
dC = api('GET', f'/api/insurance/rfqs/{ridC}', headers=A).json()
chk(all(a['status'] == 'cancelled' for a in dC['assignments']), 'atamalar cancelled durumunda', json.dumps([a['status'] for a in dC['assignments']]))
hC = api('GET', f'/api/insurance/rfqs/{ridC}/history', headers=A).json()
chk(hC['history'][-1]['toStatus'] == 'cancelled' and '2 açık atama' in str(hC['history'][-1].get('note')), 'iptal geçişi zaman çizelgesinde (notlu)', str(hC['history'][-1].get('note')))
# T4 (I2) — ilk görüntülemede iç bildirim (rfq_viewed)
rfqV = api('POST', '/api/insurance/rfqs', json_body=1, data=json.dumps({
    'title': 'V59 Görüntüleme Bildirimi', 'commodity': 'Test Görüntüleme', 'transportMode': 'sea', 'currency': 'USD'}), headers=A).json()
ridV = rfqV['id']
api('POST', f'/api/insurance/rfqs/{ridV}/send', json_body=1, data=json.dumps({'agencyIds': [ag1['id']]}), headers={**A, 'Idempotency-Key': 'v59-smoke-viewed-send-01'})
api('GET', f'/api/insurance/portal/rfqs/{ridV}', headers=H1)
api('GET', f'/api/insurance/portal/rfqs/{ridV}', headers=H1)  # ikinci görüntüleme — bildirim YOK (yalnız ilk)
notifV = api('GET', '/api/insurance/notifications?pageSize=100', headers=A).json()
viewedEvents = [n for n in notifV['notifications'] if n.get('event') == 'rfq_viewed' and n.get('entityId') == ridV]
chk(len(viewedEvents) == 1, '"Talep görüntülendi" bildirimi: yalnız İLK görüntülemede 1 kayıt (§16)', json.dumps({'rfqViewed': len(viewedEvents)}))
# T5 (I3) — poliçe zaman çizelgesi: yeni geçiş kaydedilir + detay embedded
api('PATCH', f'/api/insurance/policies/{pid8}/status', json_body=1, data=json.dumps({'status': 'pending_documents'}), headers=A)
polH = api('GET', f'/api/insurance/policies/{pid8}/history', headers=A).json()
chk(polH['total'] >= 1 and polH['history'][-1]['fromStatus'] == 'preparation' and polH['history'][-1]['toStatus'] == 'pending_documents', 'poliçe zaman çizelgesi: preparation → pending_documents', json.dumps(polH['history'][-1], default=str))
pd8H = api('GET', f'/api/insurance/policies/{pid8}', headers=A).json()
chk(any(x['toStatus'] == 'pending_documents' for x in pd8H.get('history', [])), 'poliçe detayı embedded history alanı', str(len(pd8H.get('history', []))))
# T6 (I4) — portal docsMissing: belge bekleyen 1 → belge yükle+onayla+issued → 0 (gerçek sayım)
ovA = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk(ovA['stats2'].get('docsMissing') == 1, 'portal docsMissing: belge bekleyen poliçe sayılı (§7.1)', str(ovA['stats2'].get('docsMissing')))
api('POST', f'/api/insurance/portal/policies/{pid8}/documents', headers={**H1, 'x-upload-ticket': upload_ticket(H1, 'policy')},
    files={'file': ('v59-police-belgesi.pdf', io.BytesIO(PDF), 'application/pdf')},
    data={'category': 'policy', 'title': 'V59 Poliçe Belgesi', 'shareWithAgency': '1'})
docUp = api('GET', f'/api/insurance/portal/policies/{pid8}', headers=H1).json()
docUpId = next(d['id'] for d in docUp['policy']['documents'] if d['title'] == 'V59 Poliçe Belgesi')
api('PATCH', f'/api/insurance/documents/{docUpId}', json_body=1, data=json.dumps({'status': 'approved'}), headers=A)
api('PATCH', f'/api/insurance/policies/{pid8}/status', json_body=1, data=json.dumps({'status': 'issued'}), headers=A)
ovB = api('GET', '/api/insurance/portal/overview', headers=H1).json()
chk(ovB['stats2'].get('docsMissing') == 0, 'portal docsMissing: belge onaylı + issued → 0 (gerçek koşullara bağlı sayım)', str(ovB['stats2'].get('docsMissing')))
polH2 = api('GET', f'/api/insurance/policies/{pid8}/history', headers=A).json()
chk(any(x['toStatus'] == 'issued' for x in polH2['history']), 'poliçe zaman çizelgesi: issued geçişi de kayıtlı', json.dumps([x['toStatus'] for x in polH2['history']]))
# T7 — audit izi
actsT = [e['action'] for e in api('GET', '/api/insurance/audit?pageSize=200', headers=A).json()['entries']]
chk('insurance.assignment.expired' in actsT, 'denetim izi: insurance.assignment.expired (sweep)')

s('FAZ U — v60 FAZ J: Origin/Referer doğrulama (defense-in-depth) + system-info originGuard')
# J1 guard'ı oturum middleware'inden ÖNCE koşar; yalnız POST/PATCH/PUT/DELETE'te aktif.
# Not: 127.0.0.1 hedefi dev/preview muafiyetine girer → bu testlerde Host başlığı
# 'eximera-smoke.local' ile override edilerek zorlama kanıtlanır (prod: Host korunur).
HU = {'Host': 'eximera-smoke.local'}
JOBS = json.dumps({})
api('POST', '/api/insurance/integration/jobs/run', expect=403, json_body=1, data=JOBS, headers={**A, **HU, 'Origin': 'https://kotu-ornek.example'})
chk(True, 'J1: yabancı Origin POST → 403 (oturumla bile reddedilir)', 'Origin: https://kotu-ornek.example')
api('POST', '/api/insurance/integration/jobs/run', expect=403, json_body=1, data=JOBS, headers={**HU, 'Origin': 'https://kotu-ornek.example'})
chk(True, 'J1: yabancı Origin POST oturumsuz → 403 (401 değil — katman oturumdan önce)', 'guard sırası doğru')
api('POST', '/api/insurance/integration/jobs/run', expect=403, json_body=1, data=JOBS, headers={**A, **HU, 'Origin': 'null'})
chk(True, "J1: ayrıştırılamayan Origin ('null' literal) → 403", 'Origin: null')
api('POST', '/api/insurance/integration/jobs/run', expect=403, json_body=1, data=JOBS, headers={**A, **HU, 'Referer': 'https://kotu-ornek.example/sayfa'})
chk(True, 'J1: yabancı Referer POST (Origin yok) → 403', 'Referer: https://kotu-ornek.example/...')
rU5 = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data=JOBS, headers={**A, **HU, 'Origin': 'http://eximera-smoke.local'})
chk(rU5.json().get('ok') is True and 'expiredAssignments' in rU5.json(), 'J1: same-origin POST → geçer (jobs/run çalıştı)', str(rU5.json())[:80])
rU6 = api('POST', '/api/insurance/integration/jobs/run', json_body=1, data=JOBS, headers={**A, **HU})
chk('expiredRfqs' in rU6.json(), 'J1: Origin/Referer yok (makine-makine: curl/webhook/smoke) → geçer', str(rU6.json())[:80])
rU7 = api('GET', '/api/insurance/audit?pageSize=1', headers={**A, **HU, 'Origin': 'https://kotu-ornek.example'})
chk(len(rU7.json().get('entries', [])) >= 1, 'J1: GET yabancı Origin → geçer (denetim kapsamı yalnız mutasyon)', str(rU7.status_code))
sysU = api('GET', '/api/insurance/system-info', headers=A).json()
og = sysU.get('originGuard') or {}
chk(og.get('mode') == 'auto' and og.get('extraOrigins') == [] and 'rules' in og, 'sistem ayarları: originGuard raporu (mode=auto, ek köken yok)', json.dumps(og)[:90])

print(f'\n{"="*70}')
print(f'SONUÇ: {"TAMAM" if not FAIL else "HATA VAR"} — {OK} check başarılı, {len(FAIL)} başarısız')
for f in FAIL: print('  FAIL:', f)
sys.exit(1 if FAIL else 0)
