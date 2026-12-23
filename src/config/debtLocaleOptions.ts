import type { LanguageCode } from '../i18n';

export interface DebtOptionItem {
  id: string;
  label: string;
}

export interface LocaleDebtConfig {
  loanTypes: DebtOptionItem[];
  creditCardBanks: DebtOptionItem[];
}

export const DEBT_LOCALE_OPTIONS: Record<LanguageCode, LocaleDebtConfig> = {
  tr: {
    loanTypes: [
      { id: 'ihtiyac', label: 'İhtiyaç Kredisi' },
      { id: 'konut', label: 'Konut Kredisi' },
      { id: 'tasit', label: 'Taşıt Kredisi' },
      { id: 'kmh', label: 'KMH (Ek Hesap)' },
      { id: 'esnaf_ticari', label: 'Esnaf / Ticari Kredi' },
      { id: 'egitim', label: 'Eğitim Kredisi' },
    ],
    creditCardBanks: [
      { id: 'garanti', label: 'Garanti BBVA' },
      { id: 'isbank', label: 'İş Bankası' },
      { id: 'yapikredi', label: 'Yapı Kredi' },
      { id: 'akbank', label: 'Akbank' },
      { id: 'ziraat', label: 'Ziraat Bankası' },
      { id: 'qnb', label: 'QNB Finansbank' },
      { id: 'halkbank', label: 'Halkbank' },
      { id: 'vakifbank', label: 'VakıfBank' },
    ],
  },
  en: {
    loanTypes: [
      { id: 'personal', label: 'Personal Loan' },
      { id: 'mortgage', label: 'Mortgage' },
      { id: 'auto', label: 'Auto Loan' },
      { id: 'student', label: 'Student Loan' },
      { id: 'home_equity', label: 'Home Equity Loan' },
      { id: 'business', label: 'Business Loan' },
    ],
    creditCardBanks: [
      { id: 'chase', label: 'Chase' },
      { id: 'amex', label: 'American Express' },
      { id: 'capital_one', label: 'Capital One' },
      { id: 'citibank', label: 'Citibank' },
      { id: 'bofa', label: 'Bank of America' },
      { id: 'wells_fargo', label: 'Wells Fargo' },
      { id: 'discover', label: 'Discover' },
    ],
  },
  de: {
    loanTypes: [
      { id: 'ratenkredit', label: 'Ratenkredit' },
      { id: 'baufinanzierung', label: 'Baufinanzierung' },
      { id: 'autokredit', label: 'Autokredit' },
      { id: 'dispokredit', label: 'Dispokredit' },
      { id: 'studienkredit', label: 'Studienkredit' },
      { id: 'geschaeftskredit', label: 'Geschäftskredit' },
    ],
    creditCardBanks: [
      { id: 'deutsche_bank', label: 'Deutsche Bank' },
      { id: 'sparkasse', label: 'Sparkasse' },
      { id: 'commerzbank', label: 'Commerzbank' },
      { id: 'ing_de', label: 'ING' },
      { id: 'dkb', label: 'DKB' },
      { id: 'n26', label: 'N26' },
      { id: 'volksbank', label: 'Volksbank' },
      { id: 'barclays_de', label: 'Barclays' },
    ],
  },
  fr: {
    loanTypes: [
      { id: 'conso', label: 'Crédit à la consommation' },
      { id: 'immobilier', label: 'Prêt immobilier' },
      { id: 'auto_fr', label: 'Crédit auto' },
      { id: 'etudiant', label: 'Prêt étudiant' },
      { id: 'renouvelable', label: 'Crédit renouvelable' },
      { id: 'pro_fr', label: 'Prêt professionnel' },
    ],
    creditCardBanks: [
      { id: 'bnp_paribas', label: 'BNP Paribas' },
      { id: 'credit_agricole', label: 'Crédit Agricole' },
      { id: 'societe_generale', label: 'Société Générale' },
      { id: 'boursobank', label: 'BoursoBank' },
      { id: 'credit_mutuel', label: 'Crédit Mutuel' },
      { id: 'banque_postale', label: 'La Banque Postale' },
      { id: 'lcl', label: 'LCL' },
      { id: 'caisse_epargne', label: "Caisse d'Épargne" },
    ],
  },
  es: {
    loanTypes: [
      { id: 'personal_es', label: 'Préstamo personal' },
      { id: 'hipoteca', label: 'Hipoteca' },
      { id: 'coche', label: 'Préstamo coche' },
      { id: 'estudios', label: 'Préstamo estudios' },
      { id: 'linea_credito', label: 'Línea de crédito' },
      { id: 'autonomos', label: 'Préstamo autónomos / negocio' },
    ],
    creditCardBanks: [
      { id: 'santander_es', label: 'Banco Santander' },
      { id: 'bbva_es', label: 'BBVA' },
      { id: 'caixabank', label: 'CaixaBank' },
      { id: 'sabadell', label: 'Banco Sabadell' },
      { id: 'bankinter', label: 'Bankinter' },
      { id: 'ing_es', label: 'ING España' },
      { id: 'unicaja', label: 'Unicaja' },
    ],
  },
  it: {
    loanTypes: [
      { id: 'personale_it', label: 'Prestito personale' },
      { id: 'mutuo_casa', label: 'Mutuo casa' },
      { id: 'auto_it', label: 'Prestito auto' },
      { id: 'cessione_quinto', label: 'Cessione del quinto' },
      { id: 'studenti_it', label: 'Prestito studenti' },
      { id: 'aziendale_it', label: 'Finanziamento aziendale' },
    ],
    creditCardBanks: [
      { id: 'intesa', label: 'Intesa Sanpaolo' },
      { id: 'unicredit', label: 'UniCredit' },
      { id: 'banco_bpm', label: 'Banco BPM' },
      { id: 'fineco', label: 'FinecoBank' },
      { id: 'poste_italiane', label: 'Poste Italiane' },
      { id: 'bnl', label: 'BNL' },
      { id: 'mediolanum', label: 'Mediolanum' },
    ],
  },
  nl: {
    loanTypes: [
      { id: 'persoonlijk_nl', label: 'Persoonlijke lening' },
      { id: 'hypotheek', label: 'Hypotheek' },
      { id: 'auto_nl', label: 'Autolening' },
      { id: 'doorlopend', label: 'Doorlopend krediet' },
      { id: 'studie_nl', label: 'Studielening' },
      { id: 'zakelijk_nl', label: 'Zakelijke lening' },
    ],
    creditCardBanks: [
      { id: 'ing_nl', label: 'ING' },
      { id: 'rabobank', label: 'Rabobank' },
      { id: 'abn_amro', label: 'ABN AMRO' },
      { id: 'ics', label: 'ICS (Visa / Mastercard)' },
      { id: 'asn_bank', label: 'ASN Bank' },
      { id: 'bunq', label: 'bunq' },
      { id: 'sns_bank', label: 'SNS Bank' },
    ],
  },
  sv: {
    loanTypes: [
      { id: 'privatlan', label: 'Privatlån' },
      { id: 'bolan_sv', label: 'Bolån' },
      { id: 'billan_sv', label: 'Billån' },
      { id: 'studielan_csn', label: 'Studielån (CSN)' },
      { id: 'kontokredit', label: 'Kontokredit' },
      { id: 'foretagslan', label: 'Företagslån' },
    ],
    creditCardBanks: [
      { id: 'swedbank', label: 'Swedbank' },
      { id: 'seb', label: 'SEB' },
      { id: 'handelsbanken_sv', label: 'Handelsbanken' },
      { id: 'nordea_sv', label: 'Nordea' },
      { id: 'lansforsakringar', label: 'Länsförsäkringar Bank' },
      { id: 'ica_banken', label: 'ICA Banken' },
      { id: 'klarna', label: 'Klarna' },
    ],
  },
  nb: {
    loanTypes: [
      { id: 'forbrukslan', label: 'Forbrukslån' },
      { id: 'boliglan_nb', label: 'Boliglån' },
      { id: 'billan_nb', label: 'Billån' },
      { id: 'studielan_nb', label: 'Studielån (Lånekassen)' },
      { id: 'rammelan', label: 'Rammelån' },
      { id: 'bedriftslan', label: 'Bedriftslån' },
    ],
    creditCardBanks: [
      { id: 'dnb', label: 'DNB' },
      { id: 'nordea_nb', label: 'Nordea' },
      { id: 'sparebank1', label: 'SpareBank 1' },
      { id: 'handelsbanken_nb', label: 'Handelsbanken' },
      { id: 'bank_norwegian', label: 'Bank Norwegian' },
      { id: 'sbanken', label: 'Sbanken' },
      { id: 'danske_nb', label: 'Danske Bank' },
    ],
  },
  da: {
    loanTypes: [
      { id: 'forbrugslan', label: 'Forbrugslån' },
      { id: 'boliglan_da', label: 'Boliglån / Realkreditlån' },
      { id: 'billan_da', label: 'Billån' },
      { id: 'su_lan', label: 'SU-lån' },
      { id: 'kassekredit', label: 'Kassekredit' },
      { id: 'erhvervslan', label: 'Erhvervslån' },
    ],
    creditCardBanks: [
      { id: 'danske_da', label: 'Danske Bank' },
      { id: 'nordea_da', label: 'Nordea' },
      { id: 'jyske_bank', label: 'Jyske Bank' },
      { id: 'nykredit', label: 'Nykredit' },
      { id: 'sydbank', label: 'Sydbank' },
      { id: 'lunar', label: 'Lunar' },
      { id: 'spar_nord', label: 'Spar Nord' },
    ],
  },
  ja: {
    loanTypes: [
      { id: 'card_loan', label: 'カードローン' },
      { id: 'housing_loan', label: '住宅ローン' },
      { id: 'car_loan', label: 'マイカーローン' },
      { id: 'education_loan', label: '教育ローン' },
      { id: 'free_loan', label: 'フリーローン' },
      { id: 'business_loan_ja', label: 'ビジネスローン' },
    ],
    creditCardBanks: [
      { id: 'smbc', label: '三井住友カード (SMBC)' },
      { id: 'rakuten', label: '楽天カード' },
      { id: 'jcb', label: 'JCBカード' },
      { id: 'mufg_nicos', label: '三菱UFJニコス' },
      { id: 'aeon', label: 'イオンカード' },
      { id: 'epos', label: 'エポスカード' },
      { id: 'amex_ja', label: 'アメリカン・エキスプレス' },
    ],
  },
  ko: {
    loanTypes: [
      { id: 'credit_loan_ko', label: '신용대출' },
      { id: 'mortgage_ko', label: '주택담보대출' },
      { id: 'jeonse_loan', label: '전세자금대출' },
      { id: 'auto_loan_ko', label: '자동차 할부·대출' },
      { id: 'minus_account', label: '마이너스 통장' },
      { id: 'student_loan_ko', label: '학자금 대출' },
    ],
    creditCardBanks: [
      { id: 'shinhan', label: '신한카드' },
      { id: 'samsung', label: '삼성카드' },
      { id: 'hyundai', label: '현대카드' },
      { id: 'kb', label: 'KB국민카드' },
      { id: 'lotte', label: '롯데카드' },
      { id: 'woori', label: '우리카드' },
      { id: 'hana', label: '하나카드' },
      { id: 'bc', label: 'BC카드' },
    ],
  },
  pt: {
    loanTypes: [
      { id: 'pessoal_pt', label: 'Crédito pessoal' },
      { id: 'habitacao', label: 'Crédito habitação' },
      { id: 'automovel', label: 'Crédito automóvel' },
      { id: 'consolidado', label: 'Crédito consolidado' },
      { id: 'educacao_pt', label: 'Crédito educação' },
      { id: 'empresarial_pt', label: 'Crédito empresarial' },
    ],
    creditCardBanks: [
      { id: 'millennium', label: 'Millennium bcp' },
      { id: 'cgd', label: 'Caixa Geral de Depósitos' },
      { id: 'novo_banco', label: 'Novo Banco' },
      { id: 'santander_pt', label: 'Santander' },
      { id: 'bpi', label: 'Banco BPI' },
      { id: 'activobank', label: 'ActivoBank' },
      { id: 'nubank', label: 'Nubank' },
      { id: 'itau', label: 'Itaú' },
    ],
  },
};

export function getDebtLocaleConfig(lang: LanguageCode): LocaleDebtConfig {
  return DEBT_LOCALE_OPTIONS[lang] ?? DEBT_LOCALE_OPTIONS.en;
}
