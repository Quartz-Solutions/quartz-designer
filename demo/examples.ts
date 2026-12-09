import {
  CERTIFICATE_VARIABLES,
  createTemplate,
  newId,
  type DesignElement,
  type LocalizedText,
  type QrElement,
  type ShapeElement,
  type SignatureElement,
  type Template,
  type TextElement,
  type TextStyle,
  type VariableData,
  type VariableDefinition,
} from '@quartz-solutions/designer-core'

/** One ready-made design with the variables it uses and believable sample data. */
export interface Example {
  id: string
  title: LocalizedText
  description: LocalizedText
  /** Shown on the gallery card, e.g. "80 mm roll". */
  format: string
  template: Template
  variables: VariableDefinition[]
}

// ---- small builders ------------------------------------------------------
type Box = [x: number, y: number, w: number, h: number]
const base = (name: string, [x, y, w, h]: Box) => ({ id: newId('el'), name, xMm: x, yMm: y, wMm: w, hMm: h, rotation: 0, locked: false, hidden: false })

function text(name: string, box: Box, en: string, ar: string, style: Partial<TextStyle> = {}): TextElement {
  return {
    ...base(name, box),
    type: 'text',
    content: { en, ar },
    style: { fontFamily: 'Inter', fontSize: 10, fontWeight: 400, italic: false, color: '#1f2937', align: 'start', lineHeight: 1.3, letterSpacing: 0, fit: 'shrink', ...style },
  }
}
function rect(name: string, box: Box, opts: Partial<ShapeElement> = {}): ShapeElement {
  return { ...base(name, box), type: 'shape', shape: 'rect', stroke: null, strokeWidthMm: 0.4, borderStyle: 'solid', fill: null, radiusMm: 0, ...opts }
}
function line(name: string, box: Box, opts: Partial<ShapeElement> = {}): ShapeElement {
  return { ...base(name, box), type: 'shape', shape: 'line', stroke: '#9ca3af', strokeWidthMm: 0.3, borderStyle: 'dashed', fill: null, radiusMm: 0, ...opts }
}
function qr(name: string, box: Box, value: string, color = '#111111', background = '#ffffff'): QrElement {
  return { ...base(name, box), type: 'qr', value, color, background }
}
function logo(box: Box): DesignElement {
  return { ...base('Logo', box), type: 'logo', fit: 'contain' }
}
function signature(name: string, box: Box, en: string, ar: string, color = '#374151'): SignatureElement {
  return { ...base(name, box), type: 'signature', assetId: 'demo-signature', caption: { en, ar }, style: { fontFamily: 'Inter', fontSize: 8, color } }
}
function page(widthMm: number, heightMm: number, kind: string, background = '#ffffff'): Template {
  const t = createTemplate({ kind })
  t.page = { ...t.page, size: 'custom', orientation: widthMm > heightMm ? 'landscape' : 'portrait', widthMm, heightMm, background: { color: background, assetId: null } }
  return t
}
const v = (key: string, en: string, ar: string, sample: string | LocalizedText): VariableDefinition => ({ key, label: { en, ar }, sample })
const lock = <T extends DesignElement>(el: T): T => ({ ...el, locked: true })

// ---- 1. Certificate --------------------------------------------------------
function certificate(): Example {
  const t = createTemplate({ kind: 'certificate' })
  t.page.background.color = '#f8f4eb'
  t.elements = [
    lock(rect('Outer frame', [7, 7, 283, 196], { stroke: '#9a5d16', strokeWidthMm: 1.6, borderStyle: 'double' })),
    lock(rect('Inner frame', [12, 12, 273, 186], { stroke: '#dfaa5b', strokeWidthMm: 0.3 })),
    logo([128.5, 20, 40, 16]),
    text('Title', [30, 42, 237, 18], 'Certificate of Completion', 'شهادة إتمام', { fontFamily: 'Fraunces', fontSize: 34, fontWeight: 600, color: '#1b1813', align: 'center', letterSpacing: -0.3 }),
    line('Ornament', [118.5, 63, 60, 0.6], { stroke: '#dfaa5b', strokeWidthMm: 0.6, borderStyle: 'solid' }),
    text('Lead line', [30, 68, 237, 9], 'THIS CERTIFIES THAT', 'نشهد بأن', { fontFamily: 'JetBrains Mono', fontSize: 9.5, color: '#6b655b', align: 'center', letterSpacing: 2 }),
    text('Recipient name', [30, 79, 237, 20], '{{recipient.name}}', '{{recipient.name}}', { fontFamily: 'Fraunces', fontSize: 36, fontWeight: 500, italic: true, color: '#9a5d16', align: 'center' }),
    text('Activity', [40, 102, 217, 18], 'has successfully completed {{activity.title}} with a score of {{score}} on {{issued_at}}.', 'قد أتمّ بنجاح {{activity.title}} بدرجة {{score}} بتاريخ {{issued_at}}.', { fontSize: 12.5, color: '#3d3830', align: 'center', fit: 'wrap' }),
    signature('Signature', [32, 150, 64, 30], 'Omar Haddad · Chief Information Security Officer', 'عمر حداد · مدير أمن المعلومات'),
    qr('QR code', [246, 150, 28, 28], '{{certificate.verify_url}}'),
    text('Certificate code', [196, 180, 78, 6], 'Code {{certificate.code}}', 'الرمز {{certificate.code}}', { fontSize: 7.5, color: '#6b7280', align: 'end' }),
  ]
  return {
    id: 'certificate',
    title: { en: 'Certificate of completion', ar: 'شهادة إتمام' },
    description: { en: 'Training and events, with a verification QR.', ar: 'للتدريب والفعاليات، مع رمز تحقق.' },
    format: 'A4 landscape',
    template: t,
    variables: CERTIFICATE_VARIABLES,
  }
}

// ---- 2. Restaurant receipt -------------------------------------------------
function restaurantReceipt(): Example {
  const t = page(80, 196, 'receipt')
  const mono = { fontSize: 8.5, lineHeight: 1.55, fit: 'wrap' as const }
  t.elements = [
    logo([24, 5, 32, 12]),
    text('Restaurant', [4, 19, 72, 7], '{{restaurant.name}}', '{{restaurant.name}}', { fontFamily: 'Cairo', fontSize: 13, fontWeight: 700, align: 'center' }),
    text('Address', [4, 26, 72, 11], '{{restaurant.address}}\nTel {{restaurant.phone}} · VAT {{restaurant.vat}}', '{{restaurant.address}}\nهاتف {{restaurant.phone}} · الرقم الضريبي {{restaurant.vat}}', { fontSize: 7, color: '#4b5563', align: 'center', fit: 'wrap' }),
    text('Invoice label', [4, 38, 72, 6], 'SIMPLIFIED TAX INVOICE', 'فاتورة ضريبية مبسطة', { fontSize: 8, fontWeight: 700, align: 'center', letterSpacing: 0.6 }),
    line('Rule', [4, 45, 72, 0.4]),
    text('Order', [4, 47, 72, 13], 'Order #{{order.number}} · Table {{order.table}}\n{{order.date}} · {{order.time}}\nServed by {{order.waiter}}', 'طلب رقم {{order.number}} · طاولة {{order.table}}\n{{order.date}} · {{order.time}}\nخدمكم {{order.waiter}}', { fontSize: 7.5, color: '#374151', fit: 'wrap' }),
    line('Rule', [4, 62, 72, 0.4]),
    text('Items', [4, 65, 50, 40], '{{order.items}}', '{{order.items}}', mono),
    text('Prices', [54, 65, 22, 40], '{{order.prices}}', '{{order.prices}}', { ...mono, align: 'end' }),
    line('Rule', [4, 107, 72, 0.4]),
    text('Total labels', [4, 110, 44, 17], 'Subtotal\nVAT 15%\nService', 'المجموع الفرعي\nضريبة القيمة المضافة ١٥٪\nالخدمة', { ...mono, color: '#4b5563' }),
    text('Total values', [48, 110, 28, 17], '{{order.subtotal}}\n{{order.vat}}\n{{order.service}}', '{{order.subtotal}}\n{{order.vat}}\n{{order.service}}', { ...mono, align: 'end' }),
    line('Rule', [4, 129, 72, 0.4], { borderStyle: 'solid', stroke: '#111111' }),
    text('Total label', [4, 131, 36, 9], 'TOTAL', 'الإجمالي', { fontFamily: 'Cairo', fontSize: 13, fontWeight: 700 }),
    text('Total', [36, 131, 40, 9], '{{order.total}} SAR', '{{order.total}} ر.س', { fontFamily: 'Cairo', fontSize: 13, fontWeight: 700, align: 'end' }),
    text('Payment', [4, 141, 72, 5], 'Paid by {{payment.method}}', 'الدفع: {{payment.method}}', { fontSize: 7.5, color: '#4b5563', align: 'center' }),
    qr('E-invoice QR', [25, 148, 30, 30], '{{invoice.qr}}'),
    text('Thanks', [4, 180, 72, 10], 'Thank you for dining with us!\nSahtein', 'شكرًا لزيارتكم\nصحتين وعافية', { fontFamily: 'Cairo', fontSize: 9, fontWeight: 600, align: 'center', fit: 'wrap' }),
  ]
  return {
    id: 'restaurant-receipt',
    title: { en: 'Restaurant receipt', ar: 'فاتورة مطعم' },
    description: { en: 'Thermal receipt with VAT and an e-invoice QR.', ar: 'فاتورة حرارية مع الضريبة ورمز الفاتورة الإلكترونية.' },
    format: '80 mm roll',
    template: t,
    variables: [
      v('restaurant.name', 'Restaurant', 'المطعم', { en: 'Zaytouna Kitchen', ar: 'مطبخ زيتونة' }),
      v('restaurant.address', 'Address', 'العنوان', { en: 'King Fahd Rd, Olaya, Riyadh', ar: 'طريق الملك فهد، العليا، الرياض' }),
      v('restaurant.phone', 'Phone', 'الهاتف', '011 456 7890'),
      v('restaurant.vat', 'VAT number', 'الرقم الضريبي', '310 245 678 900 003'),
      v('order.number', 'Order number', 'رقم الطلب', '1048'),
      v('order.table', 'Table', 'الطاولة', '12'),
      v('order.date', 'Date', 'التاريخ', { en: '9 Dec 2026', ar: '٩ ديسمبر ٢٠٢٦' }),
      v('order.time', 'Time', 'الوقت', { en: '8:42 PM', ar: '٨:٤٢ م' }),
      v('order.waiter', 'Waiter', 'النادل', { en: 'Sami', ar: 'سامي' }),
      v('order.items', 'Items', 'الأصناف', { en: '2 × Chicken shawarma plate\n1 × Fattoush salad\n3 × Fresh lemon mint\n1 × Kunafa with cream', ar: '٢ × صحن شاورما دجاج\n١ × سلطة فتوش\n٣ × ليمون بالنعناع\n١ × كنافة بالقشطة' }),
      v('order.prices', 'Prices', 'الأسعار', '52.00\n18.00\n39.00\n22.00'),
      v('order.subtotal', 'Subtotal', 'المجموع الفرعي', '131.00'),
      v('order.vat', 'VAT', 'الضريبة', '19.65'),
      v('order.service', 'Service', 'الخدمة', '0.00'),
      v('order.total', 'Total', 'الإجمالي', '150.65'),
      v('payment.method', 'Payment method', 'طريقة الدفع', { en: 'mada •••• 4821', ar: 'مدى •••• 4821' }),
      v('invoice.qr', 'E-invoice data', 'بيانات الفاتورة الإلكترونية', 'AQ9aYXl0b3VuYSBLaXRjaGVuAg8zMTAyNDU2Nzg5MDAwMDM='),
    ],
  }
}

// ---- 3. Retail receipt -----------------------------------------------------
function retailReceipt(): Example {
  const t = page(80, 178, 'receipt')
  const mono = { fontSize: 8.5, lineHeight: 1.55, fit: 'wrap' as const }
  t.elements = [
    rect('Header band', [0, 0, 80, 24], { fill: '#111827' }),
    text('Store', [4, 4, 72, 9], '{{store.name}}', '{{store.name}}', { fontFamily: 'Cairo', fontSize: 15, fontWeight: 700, color: '#ffffff', align: 'center', letterSpacing: 1 }),
    text('Branch', [4, 13, 72, 8], '{{store.branch}} · {{store.phone}}', '{{store.branch}} · {{store.phone}}', { fontSize: 7.5, color: '#d1d5db', align: 'center' }),
    text('Receipt meta', [4, 28, 72, 11], 'Receipt {{sale.number}} · {{sale.date}}\nCashier {{sale.cashier}} · Till {{sale.till}}', 'إيصال {{sale.number}} · {{sale.date}}\nالكاشير {{sale.cashier}} · الصندوق {{sale.till}}', { fontSize: 7.5, color: '#374151', fit: 'wrap' }),
    line('Rule', [4, 41, 72, 0.4]),
    text('Items', [4, 44, 50, 46], '{{sale.items}}', '{{sale.items}}', mono),
    text('Prices', [54, 44, 22, 46], '{{sale.prices}}', '{{sale.prices}}', { ...mono, align: 'end' }),
    line('Rule', [4, 92, 72, 0.4]),
    text('Discount', [4, 95, 72, 6], 'Member discount −{{sale.discount}}', 'خصم الأعضاء −{{sale.discount}}', { fontSize: 8, color: '#059669', fontWeight: 600 }),
    text('Total label', [4, 103, 36, 10], 'TOTAL', 'الإجمالي', { fontFamily: 'Cairo', fontSize: 14, fontWeight: 700 }),
    text('Total', [36, 103, 40, 10], '{{sale.total}} SAR', '{{sale.total}} ر.س', { fontFamily: 'Cairo', fontSize: 14, fontWeight: 700, align: 'end' }),
    text('VAT note', [4, 113, 72, 5], 'Prices include 15% VAT ({{sale.vat}})', 'الأسعار شاملة ضريبة ١٥٪ ({{sale.vat}})', { fontSize: 7, color: '#6b7280' }),
    rect('Points box', [4, 121, 72, 13], { stroke: '#111827', strokeWidthMm: 0.3, borderStyle: 'dashed', radiusMm: 2 }),
    text('Points', [7, 122, 66, 11], 'You earned {{loyalty.earned}} points\nBalance: {{loyalty.balance}} points', 'ربحت {{loyalty.earned}} نقطة\nرصيدك: {{loyalty.balance}} نقطة', { fontSize: 8, align: 'center', fit: 'wrap' }),
    qr('Returns QR', [27, 137, 26, 26], '{{sale.returns_url}}'),
    text('Returns', [4, 164, 72, 10], 'Scan to return within 14 days\nKeep this receipt', 'امسح للإرجاع خلال ١٤ يومًا\nاحتفظ بهذا الإيصال', { fontSize: 7.5, color: '#4b5563', align: 'center', fit: 'wrap' }),
  ]
  return {
    id: 'retail-receipt',
    title: { en: 'Shop receipt', ar: 'إيصال متجر' },
    description: { en: 'Purchase receipt with discount, loyalty points and returns QR.', ar: 'إيصال شراء مع الخصم ونقاط الولاء ورمز الإرجاع.' },
    format: '80 mm roll',
    template: t,
    variables: [
      v('store.name', 'Store', 'المتجر', { en: 'NOVA MARKET', ar: 'نوفا ماركت' }),
      v('store.branch', 'Branch', 'الفرع', { en: 'Al Nakheel Mall', ar: 'النخيل مول' }),
      v('store.phone', 'Phone', 'الهاتف', '920 012 345'),
      v('sale.number', 'Receipt number', 'رقم الإيصال', 'R-77421'),
      v('sale.date', 'Date', 'التاريخ', { en: '9 Dec 2026 18:20', ar: '٩ ديسمبر ٢٠٢٦ ١٨:٢٠' }),
      v('sale.cashier', 'Cashier', 'الكاشير', { en: 'Huda', ar: 'هدى' }),
      v('sale.till', 'Till', 'الصندوق', '04'),
      v('sale.items', 'Items', 'الأصناف', { en: 'Wireless earbuds\nUSB-C cable 2 m\n2 × Notebook A5\nDesk lamp LED\nGift wrap', ar: 'سماعات لاسلكية\nكيبل USB-C ٢ م\n٢ × دفتر A5\nمصباح مكتب LED\nتغليف هدية' }),
      v('sale.prices', 'Prices', 'الأسعار', '199.00\n35.00\n24.00\n89.00\n5.00'),
      v('sale.discount', 'Discount', 'الخصم', '17.60'),
      v('sale.total', 'Total', 'الإجمالي', '334.40'),
      v('sale.vat', 'VAT', 'الضريبة', '43.62'),
      v('loyalty.earned', 'Points earned', 'النقاط المكتسبة', '334'),
      v('loyalty.balance', 'Points balance', 'رصيد النقاط', '2,940'),
      v('sale.returns_url', 'Returns link', 'رابط الإرجاع', 'https://nova.example/r/R-77421'),
    ],
  }
}

// ---- 4. Event pass ---------------------------------------------------------
function eventPass(): Example {
  const t = page(105, 148, 'pass')
  t.elements = [
    rect('Header', [0, 0, 105, 44], { fill: '#1b1813' }),
    lock(rect('Lanyard slot', [40, 4, 25, 4], { stroke: '#ffffff', strokeWidthMm: 0.4, radiusMm: 2 })),
    text('Event', [6, 12, 93, 14], '{{event.name}}', '{{event.name}}', { fontFamily: 'Fraunces', fontSize: 18, fontWeight: 600, color: '#f5f1e8', align: 'center', fit: 'shrink' }),
    text('When and where', [6, 27, 93, 13], '{{event.date}}\n{{event.venue}}', '{{event.date}}\n{{event.venue}}', { fontSize: 8.5, color: '#dfaa5b', align: 'center', fit: 'wrap' }),
    text('Attendee', [6, 50, 93, 14], '{{attendee.name}}', '{{attendee.name}}', { fontFamily: 'Cairo', fontSize: 20, fontWeight: 700, align: 'center' }),
    text('Company', [6, 64, 93, 7], '{{attendee.title}} · {{attendee.company}}', '{{attendee.title}} · {{attendee.company}}', { fontSize: 9, color: '#4b5563', align: 'center' }),
    qr('Pass QR', [30, 74, 45, 45], '{{pass.token}}'),
    text('Pass id', [6, 119, 93, 5], 'Pass {{pass.id}} · Gate {{pass.gate}}', 'البطاقة {{pass.id}} · البوابة {{pass.gate}}', { fontSize: 7, color: '#6b7280', align: 'center' }),
    rect('Role band', [0, 128, 105, 20], { fill: '#9a5d16' }),
    text('Role', [6, 130, 93, 16], '{{attendee.role}}', '{{attendee.role}}', { fontFamily: 'JetBrains Mono', fontSize: 15, fontWeight: 700, color: '#f5f1e8', align: 'center', letterSpacing: 4 }),
  ]
  return {
    id: 'event-pass',
    title: { en: 'Event pass', ar: 'بطاقة فعالية' },
    description: { en: 'Lanyard badge with a check-in QR and a role band.', ar: 'بطاقة تعليق مع رمز الدخول وشريط الدور.' },
    format: 'A6 portrait',
    template: t,
    variables: [
      v('event.name', 'Event', 'الفعالية', { en: 'Cyber Week Riyadh 2026', ar: 'أسبوع الأمن السيبراني ٢٠٢٦' }),
      v('event.date', 'Date', 'التاريخ', { en: '14–16 December 2026', ar: '١٤–١٦ ديسمبر ٢٠٢٦' }),
      v('event.venue', 'Venue', 'المكان', { en: 'Riyadh Front Exhibition Centre, Hall B', ar: 'مركز واجهة الرياض للمعارض، القاعة ب' }),
      v('attendee.name', 'Attendee', 'المشارك', { en: 'Lina Haddad', ar: 'لينا حداد' }),
      v('attendee.title', 'Job title', 'المسمى', { en: 'SOC Lead', ar: 'قائدة مركز العمليات' }),
      v('attendee.company', 'Company', 'الجهة', { en: 'CyberX', ar: 'سايبر إكس' }),
      v('attendee.role', 'Role', 'الدور', { en: 'SPEAKER', ar: 'متحدث' }),
      v('pass.id', 'Pass number', 'رقم البطاقة', 'EVX-0921'),
      v('pass.gate', 'Gate', 'البوابة', 'B2'),
      v('pass.token', 'Check-in code', 'رمز الدخول', 'evx1.3f9a2c7d1e'),
    ],
  }
}

// ---- 5. Business card ------------------------------------------------------
function businessCard(): Example {
  const t = page(85, 55, 'card')
  t.elements = [
    rect('Accent', [0, 0, 4, 55], { fill: '#9a5d16' }),
    text('Name', [9, 8, 48, 8], '{{card.name}}', '{{card.name}}', { fontFamily: 'Fraunces', fontSize: 14, fontWeight: 600, color: '#1b1813' }),
    text('Title', [9, 16, 48, 5], '{{card.title}}', '{{card.title}}', { fontFamily: 'JetBrains Mono', fontSize: 6, color: '#9a5d16', letterSpacing: 0.6 }),
    line('Rule', [9, 24, 18, 0.4], { stroke: '#dfaa5b', borderStyle: 'solid', strokeWidthMm: 0.5 }),
    text('Contact', [9, 28, 50, 19], '{{card.phone}}\n{{card.email}}\n{{card.website}}', '{{card.phone}}\n{{card.email}}\n{{card.website}}', { fontSize: 7, color: '#374151', lineHeight: 1.6, fit: 'wrap' }),
    logo([61, 6, 19, 9]),
    qr('vCard QR', [61, 27, 19, 19], '{{card.vcard_url}}', '#1b1813'),
  ]
  return {
    id: 'business-card',
    title: { en: 'Business card', ar: 'بطاقة عمل' },
    description: { en: 'Standard card with a contact QR.', ar: 'بطاقة قياسية مع رمز لحفظ جهة الاتصال.' },
    format: '85 × 55 mm',
    template: t,
    variables: [
      v('card.name', 'Name', 'الاسم', { en: 'Omar Haddad', ar: 'عمر حداد' }),
      v('card.title', 'Title', 'المسمى', { en: 'Chief Information Security Officer', ar: 'مدير أمن المعلومات' }),
      v('card.phone', 'Phone', 'الهاتف', '+966 50 123 4567'),
      v('card.email', 'Email', 'البريد', 'omar.haddad@cyberx.example'),
      v('card.website', 'Website', 'الموقع', 'cyberx.example'),
      v('card.vcard_url', 'Contact link', 'رابط جهة الاتصال', 'https://cyberx.example/c/omar'),
    ],
  }
}

// ---- 6. Gift voucher -------------------------------------------------------
function giftVoucher(): Example {
  const t = page(210, 99, 'voucher', '#fff7ed')
  t.elements = [
    rect('Stub', [0, 0, 70, 99], { fill: '#c2410c' }),
    text('Gift voucher', [7, 14, 56, 26], 'GIFT\nVOUCHER', 'قسيمة\nهدية', { fontFamily: 'Cairo', fontSize: 24, fontWeight: 700, color: '#ffffff', lineHeight: 1.05, fit: 'wrap' }),
    text('Amount', [7, 52, 56, 18], '{{voucher.amount}}', '{{voucher.amount}}', { fontFamily: 'Cairo', fontSize: 30, fontWeight: 700, color: '#fed7aa' }),
    text('Currency', [7, 70, 56, 7], 'Saudi riyals', 'ريال سعودي', { fontSize: 9, color: '#ffedd5' }),
    { ...line('Perforation', [20.5, 49.5, 99, 0.4], { stroke: '#9a3412', borderStyle: 'dashed', strokeWidthMm: 0.5 }), rotation: 90 },
    logo([80, 10, 34, 13]),
    text('For', [80, 28, 120, 8], 'For {{voucher.to}}', 'إلى {{voucher.to}}', { fontFamily: 'Cairo', fontSize: 14, fontWeight: 700, color: '#7c2d12' }),
    text('Message', [80, 37, 82, 22], '“{{voucher.message}}”\n— {{voucher.from}}', '«{{voucher.message}}»\n— {{voucher.from}}', { fontSize: 9.5, italic: true, color: '#44403c', fit: 'wrap', lineHeight: 1.45 }),
    text('Code', [80, 64, 82, 8], 'Code  {{voucher.code}}', 'الرمز  {{voucher.code}}', { fontSize: 11, fontWeight: 700, color: '#1c1917', letterSpacing: 1 }),
    text('Terms', [80, 73, 82, 16], 'Valid until {{voucher.expiry}} at all {{store.name}} branches and online. Not exchangeable for cash.', 'صالحة حتى {{voucher.expiry}} في جميع فروع {{store.name}} وعلى الموقع. غير قابلة للاستبدال نقدًا.', { fontSize: 7, color: '#78716c', fit: 'wrap' }),
    qr('Redeem QR', [170, 58, 30, 30], '{{voucher.redeem_url}}', '#7c2d12', '#fff7ed'),
  ]
  return {
    id: 'gift-voucher',
    title: { en: 'Gift voucher', ar: 'قسيمة هدية' },
    description: { en: 'Voucher with a tear-off stub and a redeem QR.', ar: 'قسيمة مع جزء قابل للقطع ورمز للاستخدام.' },
    format: '210 × 99 mm',
    template: t,
    variables: [
      v('voucher.amount', 'Amount', 'القيمة', '500'),
      v('voucher.to', 'For', 'إلى', { en: 'Sara', ar: 'سارة' }),
      v('voucher.from', 'From', 'من', { en: 'The design team', ar: 'فريق التصميم' }),
      v('voucher.message', 'Message', 'الرسالة', { en: 'Happy birthday! Treat yourself to something lovely.', ar: 'كل عام وأنتِ بخير! دلّلي نفسك بشيء جميل.' }),
      v('voucher.code', 'Code', 'الرمز', 'GV-8K2P-4QXM'),
      v('voucher.expiry', 'Valid until', 'صالحة حتى', { en: '31 Dec 2027', ar: '٣١ ديسمبر ٢٠٢٧' }),
      v('store.name', 'Store', 'المتجر', { en: 'Nova Market', ar: 'نوفا ماركت' }),
      v('voucher.redeem_url', 'Redeem link', 'رابط الاستخدام', 'https://nova.example/g/GV8K2P4QXM'),
    ],
  }
}

// ---- 7. Award ----------------------------------------------------------------
function award(): Example {
  const t = createTemplate({ kind: 'certificate', orientation: 'portrait' })
  t.page.background.color = '#1b1813'
  const gold = '#dfaa5b'
  t.elements = [
    lock(rect('Frame', [9, 9, 192, 279], { stroke: gold, strokeWidthMm: 1.4, borderStyle: 'double' })),
    { ...base('Logo (light)', [85, 26, 40, 16]), type: 'image', assetId: 'demo-logo-light', fit: 'contain', opacity: 1 } as DesignElement,
    text('Overline', [20, 56, 170, 8], 'IN RECOGNITION OF OUTSTANDING CONTRIBUTION', 'تقديرًا للإسهام المتميّز', { fontSize: 9, color: gold, align: 'center', letterSpacing: 2.5 }),
    text('Title', [20, 68, 170, 36], 'Employee\nof the Month', 'موظف\nالشهر', { fontFamily: 'Fraunces', fontSize: 42, fontWeight: 500, color: '#f5f1e8', align: 'center', lineHeight: 1.05, fit: 'wrap' }),
    line('Ornament', [80, 110, 50, 0.6], { stroke: gold, borderStyle: 'solid', strokeWidthMm: 0.6 }),
    text('Presented to', [20, 118, 170, 8], 'Presented to', 'تُمنح إلى', { fontSize: 11, color: '#cfc6b4', align: 'center' }),
    text('Name', [20, 128, 170, 20], '{{award.name}}', '{{award.name}}', { fontFamily: 'Fraunces', fontSize: 32, fontWeight: 500, italic: true, color: gold, align: 'center' }),
    text('Department', [20, 149, 170, 8], '{{award.department}} · {{award.month}}', '{{award.department}} · {{award.month}}', { fontSize: 11, color: '#ece4d3', align: 'center' }),
    text('Citation', [32, 164, 146, 34], '{{award.citation}}', '{{award.citation}}', { fontSize: 11, italic: true, color: '#cfc6b4', align: 'center', fit: 'wrap', lineHeight: 1.6 }),
    { ...signature('Signature left', [24, 222, 64, 30], 'Rana Al-Saud · Chief Executive Officer', 'رنا آل سعود · الرئيس التنفيذي', '#ece4d3'), assetId: 'demo-signature-light' },
    { ...signature('Signature right', [122, 222, 64, 30], 'Khalid Nasser · HR Director', 'خالد ناصر · مدير الموارد البشرية', '#ece4d3'), assetId: 'demo-signature-light' },
    qr('QR code', [94, 258, 22, 22], '{{certificate.verify_url}}', '#1b1813', gold),
  ]
  return {
    id: 'award',
    title: { en: 'Employee of the month', ar: 'موظف الشهر' },
    description: { en: 'Dark award certificate with two signatures.', ar: 'شهادة تكريم داكنة بتوقيعين.' },
    format: 'A4 portrait',
    template: t,
    variables: [
      v('award.name', 'Name', 'الاسم', { en: 'Faisal Al-Harbi', ar: 'فيصل الحربي' }),
      v('award.department', 'Department', 'الإدارة', { en: 'Security Operations', ar: 'عمليات الأمن' }),
      v('award.month', 'Month', 'الشهر', { en: 'November 2026', ar: 'نوفمبر ٢٠٢٦' }),
      v('award.citation', 'Citation', 'نص التكريم', { en: 'For leading the response to a live phishing campaign within minutes and turning it into a lesson the whole company learned from.', ar: 'لقيادته الاستجابة لحملة تصيّد حيّة خلال دقائق، وتحويلها إلى درس استفادت منه الشركة كلها.' }),
      v('certificate.verify_url', 'Verification link', 'رابط التحقق', 'https://cyberx.example/verify/AW-2611-07'),
    ],
  }
}

// ---- 8. Shipping label -----------------------------------------------------
function shippingLabel(): Example {
  const t = page(101.6, 152.4, 'label')
  const label = { fontSize: 7, fontWeight: 700 as const, color: '#6b7280', letterSpacing: 1 }
  t.elements = [
    lock(rect('Frame', [3, 3, 95.6, 146.4], { stroke: '#111111', strokeWidthMm: 0.8 })),
    rect('Service band', [3, 3, 95.6, 16], { fill: '#111111' }),
    text('Service', [7, 5, 60, 12], '{{shipment.service}}', '{{shipment.service}}', { fontFamily: 'Cairo', fontSize: 16, fontWeight: 700, color: '#ffffff', letterSpacing: 1.5 }),
    text('Zone', [66, 5, 28.6, 12], '{{shipment.zone}}', '{{shipment.zone}}', { fontFamily: 'Cairo', fontSize: 20, fontWeight: 700, color: '#ffffff', align: 'end' }),
    text('From label', [7, 22, 40, 4], 'FROM', 'المرسل', label),
    text('From', [7, 26, 88, 14], '{{from.name}}\n{{from.address}}', '{{from.name}}\n{{from.address}}', { fontSize: 8, fit: 'wrap' }),
    line('Rule', [3, 42, 95.6, 0.6], { stroke: '#111111', borderStyle: 'solid', strokeWidthMm: 0.6 }),
    text('To label', [7, 45, 40, 4], 'SHIP TO', 'المستلم', label),
    text('To', [7, 50, 88, 30], '{{to.name}}\n{{to.address}}\n{{to.phone}}', '{{to.name}}\n{{to.address}}\n{{to.phone}}', { fontFamily: 'Cairo', fontSize: 12, fontWeight: 600, lineHeight: 1.35, fit: 'wrap' }),
    line('Rule', [3, 83, 95.6, 0.6], { stroke: '#111111', borderStyle: 'solid', strokeWidthMm: 0.6 }),
    qr('Tracking QR', [7, 88, 42, 42], '{{shipment.tracking_url}}'),
    text('Tracking label', [53, 90, 42, 4], 'TRACKING', 'رقم التتبع', label),
    text('Tracking', [53, 95, 42, 8], '{{shipment.tracking}}', '{{shipment.tracking}}', { fontSize: 10, fontWeight: 700 }),
    text('Details', [53, 106, 42, 24], 'Weight {{shipment.weight}}\nPieces {{shipment.pieces}}\nRef {{shipment.reference}}', 'الوزن {{shipment.weight}}\nالقطع {{shipment.pieces}}\nالمرجع {{shipment.reference}}', { fontSize: 8, lineHeight: 1.6, fit: 'wrap' }),
    line('Rule', [3, 134, 95.6, 0.6], { stroke: '#111111', borderStyle: 'solid', strokeWidthMm: 0.6 }),
    text('Handling', [7, 137, 88, 9], '{{shipment.handling}}', '{{shipment.handling}}', { fontFamily: 'Cairo', fontSize: 11, fontWeight: 700, align: 'center' }),
  ]
  return {
    id: 'shipping-label',
    title: { en: 'Shipping label', ar: 'ملصق شحن' },
    description: { en: '4×6 courier label with tracking QR.', ar: 'ملصق شحن ٤×٦ مع رمز التتبع.' },
    format: '4 × 6 in',
    template: t,
    variables: [
      v('shipment.service', 'Service', 'الخدمة', { en: 'EXPRESS', ar: 'سريع' }),
      v('shipment.zone', 'Zone', 'المنطقة', 'RUH-3'),
      v('from.name', 'Sender', 'المرسل', { en: 'Nova Market Online', ar: 'نوفا ماركت أونلاين' }),
      v('from.address', 'Sender address', 'عنوان المرسل', { en: 'Warehouse 7, 2nd Industrial City, Riyadh', ar: 'المستودع ٧، المدينة الصناعية الثانية، الرياض' }),
      v('to.name', 'Recipient', 'المستلم', { en: 'Sara Al-Qahtani', ar: 'سارة القحطاني' }),
      v('to.address', 'Recipient address', 'عنوان المستلم', { en: 'Building 18, Prince Sultan St, Al Rawdah, Jeddah 23435', ar: 'مبنى ١٨، شارع الأمير سلطان، الروضة، جدة ٢٣٤٣٥' }),
      v('to.phone', 'Recipient phone', 'هاتف المستلم', '+966 55 987 6543'),
      v('shipment.tracking', 'Tracking number', 'رقم التتبع', 'NV 4471 2290 81'),
      v('shipment.tracking_url', 'Tracking link', 'رابط التتبع', 'https://track.example/NV4471229081'),
      v('shipment.weight', 'Weight', 'الوزن', '1.8 kg'),
      v('shipment.pieces', 'Pieces', 'القطع', '1 / 1'),
      v('shipment.reference', 'Reference', 'المرجع', 'R-77421'),
      v('shipment.handling', 'Handling', 'التعامل', { en: 'FRAGILE · KEEP UPRIGHT', ar: 'قابل للكسر · يُحفظ قائمًا' }),
    ],
  }
}

export const EXAMPLES: Array<() => Example> = [certificate, restaurantReceipt, retailReceipt, eventPass, businessCard, giftVoucher, award, shippingLabel]

/** Sample values of an example's variables. */
export function sampleOf(example: Example): VariableData {
  return Object.fromEntries(example.variables.map((d) => [d.key, d.sample]))
}
