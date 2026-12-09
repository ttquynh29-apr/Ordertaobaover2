import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Package,
  Truck,
  Printer,
  BarChart3,
  Users,
  Plus,
  Search,
  Copy,
  Check,
  Upload,
  Eye,
  X,
  LogOut,
  ShieldCheck,
  UserCheck,
  Trash2,
  CreditCard,
  AlertCircle,
  Clock,
  CheckCircle2,
  RefreshCw,
  FileSpreadsheet,
  Lock,
  Image as ImageIcon,
  Edit3,
  CheckSquare,
  SlidersHorizontal,
  Link as LinkIcon,
  Box,
  ShoppingBag,
  Download,
  Layers,
  Bell
} from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyAusVgOjx6G5-VptO47ED3hoVZKCBJrkIA",
  authDomain: "ordertaobao-pro.firebaseapp.com",
  projectId: "ordertaobao-pro",
  storageBucket: "ordertaobao-pro.firebasestorage.app",
  messagingSenderId: "858203900002",
  appId: "1:858203900002:web:06a46138d005b63eeae93b",
  measurementId: "G-1EH1CW30DY"
};

const CLOUDINARY_CLOUD_NAME = "ci4srmte";
const CLOUDINARY_UPLOAD_PRESET = "pncfjhcw";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

let db = null;
let STATE_DOC_REF = null;
try {
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  db = getFirestore(app);
  STATE_DOC_REF = doc(db, 'ordertaobao_app', 'main_state_2026');
} catch (err) {
  console.warn('Firebase init fallback to local state:', err);
}

const INITIAL_DATA = {
  exchangeRate: 3550,
  ctvs: [
    {
      id: 'ctv1',
      username: 'moon',
      password: '123',
      name: 'MOON',
      bankName: 'MB Bank',
      bankAccount: '',
      bankHolder: '',
      active: true
    }
  ],
  orders: [],
  taobaoOrders: [],
  batches: [],
  shipments: [],
  readyStock: []
};

// Component sinh Mã Vạch ISO Code 128 + Mã QR chuẩn quốc tế siêu nét (300 DPI)
const OfficialLabelCodes = ({ value = 'SPXVN06829104' }) => {
  const cleanCode = String(value || 'SPXVN06829104').trim().toUpperCase();
  const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(
    cleanCode
  )}&scale=4&height=14&includetext=false&backgroundcolor=ffffff`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&ecc=M&data=${encodeURIComponent(
    cleanCode
  )}`;

  return (
    <div className="w-full bg-white border border-gray-300 rounded-xl p-2 flex items-center justify-between gap-2">
      <div className="flex-1 flex flex-col items-center justify-center min-w-0">
        <img
          src={barcodeUrl}
          alt={cleanCode}
          crossOrigin="anonymous"
          className="w-full h-14 object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
        <span
          className="text-xs font-mono font-black tracking-widest text-black mt-1 notranslate"
          translate="no"
        >
          {cleanCode}
        </span>
      </div>
      <div className="w-16 h-16 shrink-0 border-l border-gray-200 pl-2 flex items-center justify-center">
        <img
          src={qrUrl}
          alt={`QR ${cleanCode}`}
          crossOrigin="anonymous"
          className="w-14 h-14 object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </div>
  );
};

// Xuất tem A6 ra file ảnh PNG 300 DPI (1050x1480px) để in nhiệt siêu nét không bao giờ nhòe
const exportSharpA6Png = async (labelData, showToastFn) => {
  if (!labelData) return;
  try {
    const cleanCode = String(labelData.spxCode || '').trim().toUpperCase();
    const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(
      cleanCode
    )}&scale=5&height=16&includetext=false&backgroundcolor=ffffff`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=4&ecc=M&data=${encodeURIComponent(
      cleanCode
    )}`;

    const loadImg = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [barImg, qrImg] = await Promise.all([loadImg(barcodeUrl), loadImg(qrUrl)]);

    const canvas = document.createElement('canvas');
    const W = 1050;
    const H = 1480;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = '#000000';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('EXPRESS A6', 54, 92);

    ctx.font = 'bold 32px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Serenade Order', W - 54, 90);
    ctx.textAlign = 'left';

    if (barImg) {
      ctx.drawImage(barImg, 54, 118, 690, 175);
    }
    if (qrImg) {
      ctx.drawImage(qrImg, W - 265, 115, 210, 210);
    }

    ctx.font = '900 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cleanCode, 399, 332);
    ctx.textAlign = 'left';

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 358);
    ctx.lineTo(W - 24, 358);
    ctx.stroke();

    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#444444';
    ctx.fillText('NGƯỜI GỬI:', 54, 412);
    ctx.fillStyle = '#000000';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('Serenade Order', 235, 412);

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 442);
    ctx.lineTo(W - 24, 442);
    ctx.stroke();

    const drawWrappedText = (text, x, startY, maxWidth, lineHeight, fontStr, color = '#000000') => {
      ctx.font = fontStr;
      ctx.fillStyle = color;
      const paragraphs = String(text || '').split('\n');
      let y = startY;
      for (const p of paragraphs) {
        const words = p.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line.trim(), x, y);
            line = words[n] + ' ';
            y += lineHeight;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line.trim(), x, y);
        y += lineHeight;
      }
      return y;
    };

    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('NGƯỜI NHẬN HÀNG:', 54, 492);

    let curY = drawWrappedText(
      `${labelData.receiverName} — ${labelData.receiverPhone}`,
      54,
      542,
      W - 108,
      46,
      '900 38px Arial, sans-serif',
      '#000000'
    );
    curY = drawWrappedText(
      labelData.receiverAddress,
      54,
      curY + 6,
      W - 108,
      42,
      '600 32px Arial, sans-serif',
      '#111111'
    );

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, curY + 18);
    ctx.lineTo(W - 24, curY + 18);
    ctx.stroke();

    curY += 68;
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('THÔNG TIN SẢN PHẨM GOM:', 54, curY);

    curY = drawWrappedText(
      labelData.itemsSummary,
      54,
      curY + 46,
      W - 108,
      42,
      'bold 32px Arial, sans-serif',
      '#000000'
    );

    if (labelData.postpaidWeight) {
      curY = drawWrappedText(
        '* Đơn phí cân trả sau',
        54,
        curY + 6,
        W - 108,
        38,
        'bold 28px Arial, sans-serif',
        '#000000'
      );
    }

    const footerY = H - 220;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, footerY);
    ctx.lineTo(W - 24, footerY);
    ctx.stroke();

    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#444444';
    ctx.fillText('TỔNG TIỀN THU HỘ (COD):', 54, footerY + 55);

    ctx.font = '900 62px Arial, sans-serif';
    ctx.fillStyle = '#000000';
    ctx.fillText(formatVND(labelData.codAmount), 54, footerY + 130);

    const payerText =
      labelData.shippingPayer === 'shop' ? 'SHOP TRẢ SHIP' : 'KHÁCH TRẢ SHIP';
    ctx.lineWidth = 4;
    ctx.strokeRect(W - 350, footerY + 45, 296, 86);
    ctx.font = '900 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(payerText, W - 202, footerY + 98);
    ctx.textAlign = 'left';

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TemA6_${cleanCode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (showToastFn) {
        showToastFn(`Đã tải ảnh tem A6 gộp đơn siêu nét (${cleanCode}.png)!`);
      }
    }, 'image/png');
  } catch (err) {
    window.print();
  }
};

const uploadImageSmart = async (file, maxWidth = 800, quality = 0.78) => {
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: 'POST', body: formData }
      );
      const data = await res.json();
      if (data.secure_url) {
        return data.secure_url;
      }
    } catch (err) {
      console.warn('Cloudinary fallback to compressed base64:', err);
    }
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const targetW = CLOUDINARY_CLOUD_NAME ? maxWidth : 360;
        const targetQ = CLOUDINARY_CLOUD_NAME ? quality : 0.45;
        if (width > targetW) {
          height = Math.round((height * targetW) / width);
          width = targetW;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', targetQ));
      };
      if (e.target && e.target.result) {
        img.src = e.target.result;
      }
    };
    reader.readAsDataURL(file);
  });
};

const downloadSharpImage = async (imageUrl, filename = 'san_pham.jpg') => {
  if (!imageUrl) return;
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
  } catch (err) {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

const recompressBase64 = (base64Str, maxWidth = 280, quality = 0.35) => {
  return new Promise((resolve) => {
    if (!base64Str || !base64Str.startsWith('data:image')) {
      resolve(base64Str);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });
};

const purgeExpiredOrderImages = (ordersList) => {
  const now = Date.now();
  let purgedCount = 0;
  let updatedTimestampCount = 0;

  const cleaned = (ordersList || []).map((ord) => {
    const isTerminal = ord.status === 'shipped_done' || ord.status === 'cancelled';
    if (!isTerminal) {
      return ord.completedAt ? { ...ord, completedAt: null } : ord;
    }

    const doneTime = ord.completedAt ? Number(ord.completedAt) : now;
    if (!ord.completedAt) {
      updatedTimestampCount++;
    }

    const hasAnyImage =
      (Array.isArray(ord.productImages) && ord.productImages.length > 0) ||
      Boolean(ord.depositBillImage) ||
      Boolean(ord.extraPaymentBillImage) ||
      Boolean(ord.commissionBillImage);

    if (now - doneTime >= SEVEN_DAYS_MS && hasAnyImage) {
      purgedCount++;
      return {
        ...ord,
        completedAt: doneTime,
        productImages: [],
        depositBillImage: '',
        extraPaymentBillImage: '',
        commissionBillImage: ''
      };
    }

    return ord.completedAt ? ord : { ...ord, completedAt: doneTime };
  });

  return { cleaned, changed: purgedCount > 0 || updatedTimestampCount > 0, purgedCount };
};

const optimizeEntirePayload = async (dataObj) => {
  const optimizedOrders = await Promise.all(
    (dataObj.orders || []).map(async (ord) => {
      const imgs = Array.isArray(ord.productImages)
        ? await Promise.all(ord.productImages.map((im) => recompressBase64(im, 260, 0.35)))
        : [];
      const bill = ord.depositBillImage
        ? await recompressBase64(ord.depositBillImage, 260, 0.35)
        : '';
      const extraBill = ord.extraPaymentBillImage
        ? await recompressBase64(ord.extraPaymentBillImage, 260, 0.35)
        : '';
      const commBill = ord.commissionBillImage
        ? await recompressBase64(ord.commissionBillImage, 260, 0.35)
        : '';
      return {
        ...ord,
        productImages: imgs,
        depositBillImage: bill,
        extraPaymentBillImage: extraBill,
        commissionBillImage: commBill
      };
    })
  );
  return {
    ...dataObj,
    orders: optimizedOrders
  };
};

const formatVND = (num) => {
  const n = Number(num) || 0;
  return n.toLocaleString('vi-VN') + ' ₫';
};

const formatOrderQuantityBadge = (productName, quantity) => {
  const qty = Number(quantity) || 1;
  const isMultiLineItems = String(productName || '').includes('\n');
  if (isMultiLineItems && qty > 1) {
    return `(Tổng ${qty} món)`;
  }
  return `x${qty}`;
};

const isOrderOwnedByCtv = (order, ctvObj) => {
  if (!order || !ctvObj) return false;
  if (order.ctvId && ctvObj.id && order.ctvId === ctvObj.id) return true;
  if (
    order.ctvUsername &&
    ctvObj.username &&
    String(order.ctvUsername).trim().toLowerCase() === String(ctvObj.username).trim().toLowerCase()
  ) {
    return true;
  }
  if (
    order.ctvName &&
    ctvObj.name &&
    String(order.ctvName).trim().toLowerCase() === String(ctvObj.name).trim().toLowerCase()
  ) {
    return true;
  }
  return false;
};

const ORDER_STATUSES = [
  { id: 'pending', label: 'Chờ đặt hàng', color: 'bg-gray-100 text-gray-700 border-gray-300', group: 'active' },
  { id: 'ordered_cn', label: 'Đã đặt hàng', color: 'bg-blue-100 text-blue-700 border-blue-300', group: 'active' },
  { id: 'shipping_cn', label: 'Xuất kho', color: 'bg-orange-100 text-orange-700 border-orange-300', group: 'active' },
  { id: 'arrived_vn', label: 'Có sẵn', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', group: 'active' },
  { id: 'keep', label: 'Keep', color: 'bg-purple-100 text-purple-700 border-purple-300', group: 'adjust' },
  { id: 'lost_reorder', label: 'Thất lạc / Đặt lại', color: 'bg-amber-100 text-amber-800 border-amber-300', group: 'adjust' },
  { id: 'shipped_done', label: 'Đã trả hàng', color: 'bg-teal-100 text-teal-700 border-teal-300', group: 'done' },
  { id: 'cancelled', label: 'Hủy / Hoàn', color: 'bg-red-100 text-red-700 border-red-300', group: 'done' }
];
const extractWarehouseCodes = (rawText: string): string[] => {
  const tokens = rawText
    .split(/[\r\n,;\s]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const regex = /^(?:[A-Z]{2,5}\d{8,18}|\d{10,20})(?:-\d{1,3})?$/;
  return Array.from(new Set(tokens.filter((t) => regex.test(t))));
};

// Không gắn cứng cho hàng sẵn; chỉ cần gửi khi CTV đã báo gửi và khách không còn keep
const isOrderReadyToShip = (order: any): boolean => {
  if (!order) return false;
  if (
    order.isKeeping ||
    order.status === 'Đang giao' ||
    order.status === 'Hoàn thành' ||
    order.status === 'shipped_done' ||
    order.status === 'cancelled'
  ) {
    return false;
  }
  return Boolean(order.ctvReportedShip);
};


export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState('connecting');
  const [appData, setAppData] = useState(INITIAL_DATA);
  const [toastMsg, setToastMsg] = useState('');
const [showPasteMvdModal, setShowPasteMvdModal] = useState(false);
const [rawWarehouseMsg, setRawWarehouseMsg] = useState('');
const TELEGRAM_BOT_TOKEN = ''; // Điền token bot Telegram
const TELEGRAM_CHAT_ID = '';  // Điền chat_id nhận thông báo
const notifyTelegramCtvShipped = async (order: any) => {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  const text = [
    `📦 CTV ${order.ctvName || ''} đã báo gửi đơn ${order.code || order.id}`,
    order.customerName ? `• Khách: ${order.customerName}` : '',
    order.spxTracking ? `• MVĐ SPX: ${order.spxTracking}` : '',
    order.taobaoTracking ? `• MVĐ Taobao: ${order.taobaoTracking}` : '',
    `• Trạng thái: CẦN GỬI HÀNG`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }),
    });
  } catch (err) {
    console.error('Lỗi gửi Telegram:', err);
  }
};

const handleConfirmCtvShipped = async (orderId: string) => {
  let targetOrder: any = null;
  setAppData((prev: any) => {
    const list = Array.isArray(prev?.orders) ? prev.orders : [];
    const nextOrders = list.map((o: any) => {
      if (o.id !== orderId && o.code !== orderId) return o;
      const updated = { ...o, ctvReportedShip: true, isKeeping: false };
      targetOrder = updated;
      return updated;
    });
    return { ...prev, orders: nextOrders };
  });
  if (targetOrder && isOrderReadyToShip(targetOrder)) {
    await notifyTelegramCtvShipped(targetOrder);
  }
};

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('otb_saved_user') || sessionStorage.getItem('otb_session_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const [guestPhone, setGuestPhone] = useState('');
  const [guestOrderCode, setGuestOrderCode] = useState('');
  const [guestLookupError, setGuestLookupError] = useState('');
  const [guestLookupResult, setGuestLookupResult] = useState(null);

  const [activeTab, setActiveTab] = useState('orders');
  const [orderSubTab, setOrderSubTab] = useState('active');
  const [activeStatusFilter, setActiveStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCtv, setFilterCtv] = useState('all');

  // Draft MVĐ nhanh từng đơn (như web hv)
  const [quickCnDrafts, setQuickCnDrafts] = useState({});

  const [previewImage, setPreviewImage] = useState(null);
  const [copiedText, setCopiedText] = useState('');

  const [shippingModalOrder, setShippingModalOrder] = useState(null);
  const [shipModalPhone, setShipModalPhone] = useState('');
  const [shipModalAddress, setShipModalAddress] = useState('');
  const [shipModalExtraPaid, setShipModalExtraPaid] = useState('');
  const [shipModalExtraBill, setShipModalExtraBill] = useState('');
  const [isUploadingExtraBill, setIsUploadingExtraBill] = useState(false);

  // STATE GOM ĐƠN
  const [bundleModalOrder, setBundleModalOrder] = useState(null);
  const [selectedBundleOrderIds, setSelectedBundleOrderIds] = useState([]);

  const [editOrderModal, setEditOrderModal] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deleteCtvTarget, setDeleteCtvTarget] = useState(null);
  const [deleteBatchTarget, setDeleteBatchTarget] = useState(null);

  const [readyStockSearch, setReadyStockSearch] = useState('');
  const [readyStockForm, setReadyStockForm] = useState({
    name: '',
    description: '',
    quantity: '1',
    costPriceVnd: '',
    adminSalePriceVnd: '',
    images: []
  });
  const [isUploadingReadyImages, setIsUploadingReadyImages] = useState(false);
  const [editReadyItemModal, setEditReadyItemModal] = useState(null);
  const [deleteReadyItemTarget, setDeleteReadyItemTarget] = useState(null);

  const [closeReadyModal, setCloseReadyModal] = useState(null);
  const [closeReadyForm, setCloseReadyForm] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    quantity: 1,
    commissionVnd: '',
    paymentType: 'cod',
    depositAmount: '',
    billImage: '',
    note: ''
  });
  const [isUploadingReadyBill, setIsUploadingReadyBill] = useState(false);

  const [newOrder, setNewOrder] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    items: [{ name: '', link: '' }],
    quantity: 1,
    salePriceVnd: '',
    depositVnd: '',
    commissionVnd: '',
    postpaidWeight: false,
    note: '',
    productImages: [],
    depositBillImage: ''
  });

  const handleAddProductSection = () => {
    setNewOrder((prev) => ({
      ...prev,
      items: [...prev.items, { name: '', link: '' }]
    }));
  };

  const handleRemoveProductSection = (index) => {
    setNewOrder((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      };
    });
  };

  const handleUpdateProductSection = (index, field, value) => {
    setNewOrder((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    }));
  };

  const [batchForm, setBatchForm] = useState({
    batchName: '',
    totalKg: '',
    pricePerKg: '20000',
    localShipVnd: '0',
    postpaidWeight: false,
    selectedCnTrackings: []
  });
  const [checkoutModalBatch, setCheckoutModalBatch] = useState(null);
  const [verifiedTrackings, setVerifiedTrackings] = useState([]);
  const [viewBatchModal, setViewBatchModal] = useState(null);

  const [selectedPrintOrderId, setSelectedPrintOrderId] = useState('');
  const [vnDomesticTrackingInput, setVnDomesticTrackingInput] = useState('');
  const [customCodVnd, setCustomCodVnd] = useState('');
  const [shipFeeInput, setShipFeeInput] = useState('0');
  const [shippingPayer, setShippingPayer] = useState('customer');
  const [activeLabelPreview, setActiveLabelPreview] = useState(null);

  const [newCtvForm, setNewCtvForm] = useState({
    name: '',
    username: '',
    password: ''
  });
  const [payoutModal, setPayoutModal] = useState(null);
  const [paidInputAmount, setPaidInputAmount] = useState('');
  const [payoutBillBase64, setPayoutBillBase64] = useState('');

  const [taxMonthFilter, setTaxMonthFilter] = useState('all');
  const [excludePersonalOrders, setExcludePersonalOrders] = useState(true);

  const [bankForm, setBankForm] = useState({
    bankName: '',
    bankHolder: '',
    bankAccount: ''
  });

  useEffect(() => {
    if (currentUser?.role === 'ctv') {
      const me = appData.ctvs.find(
        (c) =>
          c.id === currentUser.id ||
          (c.username &&
            currentUser.username &&
            c.username.toLowerCase() === currentUser.username.toLowerCase()) ||
          (c.name && currentUser.name && c.name.toLowerCase() === currentUser.name.toLowerCase())
      );
      if (me) {
        setBankForm({
          bankName: me.bankName || '',
          bankHolder: me.bankHolder || '',
          bankAccount: me.bankAccount || ''
        });
      }
    }
  }, [currentUser, appData.ctvs]);

  useEffect(() => {
    if (!STATE_DOC_REF) {
      setDbReady(true);
      setSyncStatus('local');
      return;
    }

    const unsubscribe = onSnapshot(
      STATE_DOC_REF,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const rawOrders = Array.isArray(data.orders) ? data.orders : [];
          const { cleaned, changed, purgedCount } = purgeExpiredOrderImages(rawOrders);

          const nextState = {
            exchangeRate: data.exchangeRate || 3550,
            ctvs: Array.isArray(data.ctvs) && data.ctvs.length > 0 ? data.ctvs : INITIAL_DATA.ctvs,
            orders: cleaned,
            taobaoOrders: Array.isArray(data.taobaoOrders) ? data.taobaoOrders : [],
            batches: Array.isArray(data.batches) ? data.batches : [],
            shipments: Array.isArray(data.shipments) ? data.shipments : [],
            readyStock: Array.isArray(data.readyStock) ? data.readyStock : []
          };

          setAppData(nextState);

          if (changed) {
            setDoc(STATE_DOC_REF, nextState).catch(() => {});
            if (purgedCount > 0) {
              showToast(`Hệ thống đã tự động dọn ảnh của ${purgedCount} đơn đã trả/hủy quá 7 ngày!`);
            }
          }
        } else {
          setDoc(STATE_DOC_REF, INITIAL_DATA).catch(() => {});
        }
        setDbReady(true);
        setSyncStatus('synced');
      },
      (error) => {
        console.warn('Firestore listener fallback:', error);
        setSyncStatus('local');
        setDbReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const updateAppData = async (nextData) => {
    const { cleaned } = purgeExpiredOrderImages(nextData.orders || []);
    const normalizedData = { ...nextData, orders: cleaned };

    setAppData(normalizedData);
    if (!STATE_DOC_REF) return true;
    setSyncStatus('saving');
    try {
      const rawSize = JSON.stringify(normalizedData).length;
      let dataToSave = normalizedData;
      if (rawSize > 850000) {
        dataToSave = await optimizeEntirePayload(normalizedData);
        setAppData(dataToSave);
      }
      await setDoc(STATE_DOC_REF, dataToSave);
      setSyncStatus('synced');
      return true;
    } catch (err) {
      console.warn('Save cloud error:', err);
      try {
        const compactData = await optimizeEntirePayload(normalizedData);
        await setDoc(STATE_DOC_REF, compactData);
        setAppData(compactData);
        setSyncStatus('synced');
        return true;
      } catch (retryErr) {
        setSyncStatus('error');
        showToast('Bộ nhớ ảnh đã đầy giới hạn 1MB! Hãy kiểm tra cấu hình Cloudinary.');
        return false;
      }
    }
  };

  const handleCopy = (text, label = '') => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedText(label || text);
    setTimeout(() => setCopiedText(''), 1800);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    const u = loginUser.trim();
    const p = loginPass.trim();

    if (u === 'admin' && p === 'adminrich') {
      const adminObj = { role: 'admin', username: 'admin', name: 'Admin (Serenade Order)' };
      setCurrentUser(adminObj);
      localStorage.setItem('otb_saved_user', JSON.stringify(adminObj));
      setActiveTab('orders');
      return;
    }

    const foundCtv = appData.ctvs.find(
      (c) => c.username.toLowerCase() === u.toLowerCase() && c.password === p
    );
    if (foundCtv) {
      if (foundCtv.active === false) {
        setLoginError('Tài khoản CTV này đã bị khóa.');
        return;
      }
      const ctvObj = {
        role: 'ctv',
        id: foundCtv.id,
        username: foundCtv.username,
        name: foundCtv.name
      };
      setCurrentUser(ctvObj);
      localStorage.setItem('otb_saved_user', JSON.stringify(ctvObj));
      setActiveTab('orders');
      return;
    }

    setLoginError('Sai tên đăng nhập hoặc mật khẩu!');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('otb_saved_user');
    sessionStorage.removeItem('otb_session_user');
    setLoginUser('');
    setLoginPass('');
  };

  const handleGuestLookup = (e) => {
    e.preventDefault();
    setGuestLookupError('');
    setGuestLookupResult(null);

    const cleanPhone = guestPhone.replace(/\s+/g, '').trim();
    const cleanCode = guestOrderCode.replace(/^#/, '').trim();

    if (!cleanPhone || !cleanCode) {
      setGuestLookupError('Vui lòng nhập đầy đủ Số điện thoại và Mã đơn hàng.');
      return;
    }

    const phoneOrders = appData.orders.filter(
      (o) => String(o.customerPhone || '').replace(/\s+/g, '').trim() === cleanPhone
    );

    const matchedOrder = phoneOrders.find(
      (o) => String(o.code || '').trim().toLowerCase() === cleanCode.toLowerCase()
    );

    if (!matchedOrder) {
      setGuestLookupError(
        'Không tìm thấy đơn hàng khớp với Số điện thoại và Mã đơn này. Vui lòng kiểm tra lại!'
      );
      return;
    }

    const completedHistory = phoneOrders.filter(
      (o) => o.status === 'shipped_done' && o.id !== matchedOrder.id
    );

    setGuestLookupResult({
      matchedOrder,
      completedHistory
    });
  };

  const nextOrderCode = useMemo(() => {
    const prefix = '26';
    const existingNums = appData.orders
      .map((o) => {
        const s = String(o.code || '');
        return s.startsWith(prefix) ? parseInt(s.slice(2), 10) || 0 : 0;
      })
      .filter((n) => n > 0);
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    const nextNum = maxNum + 1;
    return `${prefix}${nextNum < 10 ? '0' + nextNum : nextNum}`;
  }, [appData.orders]);

  const computedRemainingCod = Math.max(
    0,
    (Number(newOrder.salePriceVnd) || 0) - (Number(newOrder.depositVnd) || 0)
  );

  const handleMultiProductImageUpload = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    const uploadedList = await Promise.all(files.map((f) => uploadImageSmart(f)));
    setNewOrder((prev) => ({
      ...prev,
      productImages: [...(prev.productImages || []), ...uploadedList].slice(0, 4)
    }));
  };

  const handleUploadDepositBill = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploadedUrl = await uploadImageSmart(file);
    setNewOrder((prev) => ({ ...prev, depositBillImage: uploadedUrl }));
  };

  const handleCreateOrderCTV = async (e) => {
    e.preventDefault();
    const sale = Number(newOrder.salePriceVnd) || 0;
    const deposit = Number(newOrder.depositVnd) || 0;
    const comm = Number(newOrder.commissionVnd) || 0;

    const validItems = (newOrder.items || []).filter(
      (it) => it.name.trim() || it.link.trim()
    );
    if (validItems.length === 0 || !validItems[0].name.trim()) {
      showToast('Vui lòng nhập tên Sản phẩm 1!');
      return;
    }

    const combinedProductName =
      validItems.length === 1
        ? validItems[0].name.trim()
        : validItems.map((it, idx) => `${idx + 1}. ${it.name.trim()}`).join('\n');

    const combinedLinks =
      validItems.length === 1
        ? validItems[0].link.trim()
        : validItems
            .filter((it) => it.link.trim())
            .map((it, idx) => `${idx + 1}. ${it.link.trim()}`)
            .join('\n');

    const created = {
      id: 'ord_' + Date.now(),
      code: nextOrderCode,
      createdAt: new Date().toISOString().slice(0, 10),
      ctvId: currentUser.id,
      ctvUsername: currentUser.username || '',
      ctvName: currentUser.name,
      customerName: newOrder.customerName.trim(),
      customerPhone: newOrder.customerPhone.trim(),
      customerAddress: newOrder.customerAddress.trim(),
      productName: combinedProductName,
      sizeColor: combinedLinks,
      quantity: validItems.length > 1 ? validItems.length : Number(newOrder.quantity) || 1,
      salePriceVnd: sale,
      depositVnd: deposit,
      codVnd: Math.max(0, sale - deposit),
      commissionVnd: comm,
      commissionPaid: false,
      commissionBillImage: '',
      costCny: 0,
      directCostVnd: 0,
      cnTracking: '',
      batchId: '',
      vnShippingCostVnd: 0,
      postpaidWeight: Boolean(newOrder.postpaidWeight),
      spxTracking: '',
      shippingPayer: 'customer',
      shopShipFeeVnd: 0,
      packedDone: false,
      status: 'pending',
      completedAt: null,
      note: newOrder.note.trim(),
      productImages: newOrder.productImages || [],
      depositBillImage: newOrder.depositBillImage || '',
      extraPaymentBillImage: '',
      bundledOrderIds: []
    };

    const ok = await updateAppData({
      ...appData,
      orders: [created, ...appData.orders]
    });

    if (ok) {
      setNewOrder({
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        items: [{ name: '', link: '' }],
        quantity: 1,
        salePriceVnd: '',
        depositVnd: '',
        commissionVnd: '',
        postpaidWeight: false,
        note: '',
        productImages: [],
        depositBillImage: ''
      });
      setOrderSubTab('active');
      showToast(`Đã tạo thành công đơn hàng #${created.code}!`);
    }
  };

  const handleUploadReadyStockImages = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    setIsUploadingReadyImages(true);
    try {
      const uploaded = await Promise.all(files.map((f) => uploadImageSmart(f, 1600, 0.92)));
      setReadyStockForm((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploaded].slice(0, 4)
      }));
    } finally {
      setIsUploadingReadyImages(false);
    }
  };

  const handleCreateReadyStockItem = async (e) => {
    e.preventDefault();
    if (!readyStockForm.name.trim()) {
      showToast('Vui lòng nhập tên món hàng sẵn!');
      return;
    }

    const newItem = {
      id: 'rs_' + Date.now(),
      name: readyStockForm.name.trim(),
      description: readyStockForm.description.trim(),
      quantity: Math.max(0, Number(readyStockForm.quantity) || 1),
      costPriceVnd: Math.max(0, Number(readyStockForm.costPriceVnd) || 0),
      adminSalePriceVnd: Math.max(0, Number(readyStockForm.adminSalePriceVnd) || 0),
      images: readyStockForm.images || [],
      createdAt: new Date().toISOString().slice(0, 10)
    };

    const ok = await updateAppData({
      ...appData,
      readyStock: [newItem, ...(appData.readyStock || [])]
    });

    if (ok) {
      setReadyStockForm({
        name: '',
        description: '',
        quantity: '1',
        costPriceVnd: '',
        adminSalePriceVnd: '',
        images: []
      });
      showToast(`Đã thêm "${newItem.name}" vào Kho Hàng Sẵn!`);
    }
  };

  const handleSaveEditReadyItem = () => {
    if (!editReadyItemModal) return;
    const updatedList = (appData.readyStock || []).map((item) =>
      item.id === editReadyItemModal.id
        ? {
            ...editReadyItemModal,
            quantity: Math.max(0, Number(editReadyItemModal.quantity) || 0),
            costPriceVnd: Math.max(0, Number(editReadyItemModal.costPriceVnd) || 0),
            adminSalePriceVnd: Math.max(0, Number(editReadyItemModal.adminSalePriceVnd) || 0)
          }
        : item
    );
    updateAppData({ ...appData, readyStock: updatedList });
    setEditReadyItemModal(null);
    showToast('Đã cập nhật thông tin hàng sẵn!');
  };

  const confirmDeleteReadyItem = () => {
    if (!deleteReadyItemTarget) return;
    updateAppData({
      ...appData,
      readyStock: (appData.readyStock || []).filter((i) => i.id !== deleteReadyItemTarget.id)
    });
    setDeleteReadyItemTarget(null);
    showToast('Đã xóa sản phẩm khỏi Kho Hàng Sẵn!');
  };

  const openCloseReadyOrderModal = (item) => {
    setCloseReadyModal(item);
    setCloseReadyForm({
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      quantity: 1,
      commissionVnd: '',
      paymentType: 'cod',
      depositAmount: '',
      billImage: '',
      note: ''
    });
  };

  const handleUploadReadyOrderBill = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingReadyBill(true);
    try {
      const url = await uploadImageSmart(file);
      setCloseReadyForm((prev) => ({ ...prev, billImage: url }));
    } finally {
      setIsUploadingReadyBill(false);
    }
  };

  const handleConfirmCloseReadyOrder = async (e) => {
    e.preventDefault();
    if (!closeReadyModal || !currentUser) return;

    const qty = Math.min(
      Math.max(1, Number(closeReadyForm.quantity) || 1),
      Math.max(1, Number(closeReadyModal.quantity) || 1)
    );
    const adminBaseTotal = (Number(closeReadyModal.adminSalePriceVnd) || 0) * qty;
    const costBaseTotal = (Number(closeReadyModal.costPriceVnd) || 0) * qty;
    const comm = Math.max(0, Number(closeReadyForm.commissionVnd) || 0);
    const totalCustomerPrice = adminBaseTotal + comm;

    let paidNow = 0;
    let paymentLabel = 'COD 100%';
    if (closeReadyForm.paymentType === 'full') {
      paidNow = totalCustomerPrice;
      paymentLabel = 'Bank full 100%';
    } else if (closeReadyForm.paymentType === 'deposit') {
      paidNow = Math.min(totalCustomerPrice, Math.max(0, Number(closeReadyForm.depositAmount) || 0));
      paymentLabel = `Khách cọc ${formatVND(paidNow)}`;
    }

    const codRemaining = Math.max(0, totalCustomerPrice - paidNow);
    const fullProductLabel = closeReadyModal.description
      ? `[Hàng sẵn] ${closeReadyModal.name} (${closeReadyModal.description})`
      : `[Hàng sẵn] ${closeReadyModal.name}`;

    const combinedNote = [
      `Hàng sẵn (${paymentLabel})`,
      closeReadyForm.note.trim()
    ]
      .filter(Boolean)
      .join(' | ');

    const createdOrder = {
      id: 'ord_' + Date.now(),
      code: nextOrderCode,
      createdAt: new Date().toISOString().slice(0, 10),
      ctvId: currentUser.id,
      ctvUsername: currentUser.username || '',
      ctvName: currentUser.name,
      customerName: closeReadyForm.customerName.trim(),
      customerPhone: closeReadyForm.customerPhone.trim(),
      customerAddress: closeReadyForm.customerAddress.trim(),
      productName: fullProductLabel,
      sizeColor: 'Hàng sẵn tại kho',
      quantity: qty,
      salePriceVnd: totalCustomerPrice,
      depositVnd: paidNow,
      codVnd: codRemaining,
      commissionVnd: comm,
      commissionPaid: false,
      commissionBillImage: '',
      costCny: 0,
      directCostVnd: costBaseTotal,
      cnTracking: '',
      batchId: '',
      vnShippingCostVnd: 0,
      postpaidWeight: false,
      spxTracking: '',
      shippingPayer: 'customer',
      shopShipFeeVnd: 0,
      packedDone: false,
      status: 'arrived_vn',
      completedAt: null,
      note: combinedNote,
      productImages: closeReadyModal.images || [],
      depositBillImage: closeReadyForm.billImage || '',
      extraPaymentBillImage: '',
      bundledOrderIds: []
    };

    const updatedReadyStock = (appData.readyStock || []).map((item) =>
      item.id === closeReadyModal.id
        ? { ...item, quantity: Math.max(0, (Number(item.quantity) || 0) - qty) }
        : item
    );

    const ok = await updateAppData({
      ...appData,
      orders: [createdOrder, ...appData.orders],
      readyStock: updatedReadyStock
    });

    if (ok) {
      setCloseReadyModal(null);
      setActiveTab('orders');
      setOrderSubTab('active');
      showToast(`Đã chốt đơn hàng sẵn #${createdOrder.code} & trừ tồn kho!`);
    }
  };

  const filteredReadyStock = useMemo(() => {
    const list = appData.readyStock || [];
    if (!readyStockSearch.trim()) return list;
    const q = readyStockSearch.toLowerCase();
    return list.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(q));
  }, [appData.readyStock, readyStockSearch]);

  const updateOrderField = (orderId, patch) => {
    const updatedOrders = appData.orders.map((o) => {
      if (o.id !== orderId) return o;
      const merged = { ...o, ...patch };
      if (patch.salePriceVnd !== undefined || patch.depositVnd !== undefined) {
        merged.codVnd = Math.max(
          0,
          (Number(merged.salePriceVnd) || 0) - (Number(merged.depositVnd) || 0)
        );
      }
      if (patch.status !== undefined) {
        const isTerminal = patch.status === 'shipped_done' || patch.status === 'cancelled';
        merged.completedAt = isTerminal ? (o.completedAt || Date.now()) : null;
      }
      return merged;
    });
    updateAppData({ ...appData, orders: updatedOrders });
  };

  // Gắn MVĐ nhanh trực tiếp trên từng đơn (tương tự web hv)
  const handleQuickAttachCnTracking = (order) => {
    const rawVal =
      quickCnDrafts[order.id] !== undefined ? quickCnDrafts[order.id] : (order.cnTracking || '');
    const cleanTrk = String(rawVal || '').trim().toUpperCase();
    if (!cleanTrk) {
      showToast(`Vui lòng nhập MVĐ trước khi gắn cho đơn #${order.code}!`);
      return;
    }

    const nextStatus = order.status === 'pending' ? 'ordered_cn' : order.status;
    updateOrderField(order.id, {
      cnTracking: cleanTrk,
      status: nextStatus
    });
    showToast(`Đã gắn MVĐ ${cleanTrk} cho đơn #${order.code}!`);
  };

  const openShippingModal = (order) => {
    setShippingModalOrder(order);
    setShipModalPhone(order.customerPhone || '');
    setShipModalAddress(order.customerAddress || '');
    setShipModalExtraPaid('');
    setShipModalExtraBill(order.extraPaymentBillImage || '');
  };

  const handleUploadExtraPaymentBill = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingExtraBill(true);
    try {
      const uploadedUrl = await uploadImageSmart(file);
      setShipModalExtraBill(uploadedUrl);
    } finally {
      setIsUploadingExtraBill(false);
    }
  };

  const handleConfirmShippingReport = () => {
    if (!shippingModalOrder) return;
    const extraAmt = Math.max(0, Number(shipModalExtraPaid) || 0);
    const prevDeposit = Number(shippingModalOrder.depositVnd) || 0;
    const salePrice = Number(shippingModalOrder.salePriceVnd) || 0;
    const nextDeposit = prevDeposit + extraAmt;
    const nextCod = Math.max(0, salePrice - nextDeposit);

    const extraNoteParts = ['CTV báo giao ngay'];
    if (extraAmt > 0) {
      extraNoteParts.push(`Khách bank thêm ${formatVND(extraAmt)}`);
    }
    const updatedNote =
      (shippingModalOrder.note ? shippingModalOrder.note + ' | ' : '') + extraNoteParts.join(' - ');

    updateOrderField(shippingModalOrder.id, {
      customerPhone: shipModalPhone.trim(),
      customerAddress: shipModalAddress.trim(),
      depositVnd: nextDeposit,
      codVnd: nextCod,
      extraPaymentBillImage: shipModalExtraBill || shippingModalOrder.extraPaymentBillImage || '',
      note: updatedNote
    });

    setShippingModalOrder(null);
    showToast(
      extraAmt > 0
        ? `Đã báo giao & cộng thêm ${formatVND(extraAmt)} khách bank!`
        : 'Đã cập nhật địa chỉ & báo giao hàng cho Admin!'
    );
  };

  const handleConfirmBundleOrders = () => {
    if (!bundleModalOrder) return;
    updateOrderField(bundleModalOrder.id, {
      bundledOrderIds: selectedBundleOrderIds
    });
    setBundleModalOrder(null);
    setSelectedBundleOrderIds([]);
    showToast(
      `Đã gom ${selectedBundleOrderIds.length + 1} đơn vào chung với đơn #${bundleModalOrder.code}!`
    );
  };

  const confirmDeleteOrder = () => {
    if (!deleteConfirmId) return;
    updateAppData({
      ...appData,
      orders: appData.orders.filter((o) => o.id !== deleteConfirmId)
    });
    setDeleteConfirmId(null);
    showToast('Đã xóa đơn hàng!');
  };

  const roleOrders = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return appData.orders;
    return appData.orders.filter((o) => isOrderOwnedByCtv(o, currentUser));
  }, [appData.orders, currentUser]);

  const ctvFilteredOrders = useMemo(() => {
    if (currentUser?.role === 'admin' && filterCtv !== 'all') {
      const targetCtvObj = appData.ctvs.find((c) => c.id === filterCtv);
      if (targetCtvObj) {
        return roleOrders.filter((o) => isOrderOwnedByCtv(o, targetCtvObj));
      }
    }
    return roleOrders;
  }, [roleOrders, currentUser, filterCtv, appData.ctvs]);

  // Thống kê cho hộp thông báo trên đầu trang (tính động theo dữ liệu thực tế)
  const overviewStats = useMemo(() => {
    let waitingCount = 0;
    let adjustCountTotal = 0;
    let needShipCount = 0;

    ctvFilteredOrders.forEach((o) => {
      const stObj = ORDER_STATUSES.find((s) => s.id === o.status) || ORDER_STATUSES[0];
      if (stObj.group === 'active') {
        waitingCount++;
      }
      if (stObj.group === 'adjust') {
        adjustCountTotal++;
      }
      const isReadyToSend =
        !['shipped_done', 'cancelled'].includes(o.status) &&
        (o.status === 'arrived_vn' ||
          (Boolean(o.customerPhone) &&
            Boolean(o.customerAddress) &&
            String(o.note || '').includes('CTV báo giao ngay')));
      if (isReadyToSend) {
        needShipCount++;
      }
    });

    return {
      waitingCount,
      adjustCountTotal,
      needShipCount
    };
  }, [ctvFilteredOrders]);

  const activeStatusCounts = useMemo(() => {
    const counts = { all: 0, pending: 0, ordered_cn: 0, shipping_cn: 0, arrived_vn: 0 };
    ctvFilteredOrders.forEach((o) => {
      if (counts[o.status] !== undefined) {
        counts[o.status]++;
        counts.all++;
      }
    });
    return counts;
  }, [ctvFilteredOrders]);

  const activeCount = activeStatusCounts.all;

  const adjustCount = useMemo(
    () => ctvFilteredOrders.filter((o) => ['keep', 'lost_reorder'].includes(o.status)).length,
    [ctvFilteredOrders]
  );

  const doneCount = useMemo(
    () => ctvFilteredOrders.filter((o) => ['shipped_done', 'cancelled'].includes(o.status)).length,
    [ctvFilteredOrders]
  );

  const visibleOrders = useMemo(() => {
    return ctvFilteredOrders.filter((o) => {
      const stObj = ORDER_STATUSES.find((s) => s.id === o.status) || ORDER_STATUSES[0];
      if (stObj.group !== orderSubTab) return false;
      if (orderSubTab === 'active' && activeStatusFilter !== 'all' && o.status !== activeStatusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${o.code} ${o.customerName} ${o.customerPhone} ${o.productName} ${o.sizeColor} ${o.cnTracking} ${o.spxTracking}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ctvFilteredOrders, orderSubTab, activeStatusFilter, searchQuery]);

  const availableCnTrackings = useMemo(() => {
    const map = {};
    appData.orders.forEach((o) => {
      if (o.cnTracking && ['pending', 'ordered_cn'].includes(o.status)) {
        if (!map[o.cnTracking]) {
          map[o.cnTracking] = { cnTracking: o.cnTracking, orderCodes: [] };
        }
        map[o.cnTracking].orderCodes.push(o.code);
      }
    });
    return Object.values(map);
  }, [appData.orders]);

  const toggleCnTrackingForBatch = (trk) => {
    setBatchForm((prev) => {
      const exists = prev.selectedCnTrackings.includes(trk);
      return {
        ...prev,
        selectedCnTrackings: exists
          ? prev.selectedCnTrackings.filter((t) => t !== trk)
          : [...prev.selectedCnTrackings, trk]
      };
    });
  };

  const handleCreateBatch = (e) => {
    e.preventDefault();
    const trks = batchForm.selectedCnTrackings;
    if (trks.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 MVĐ Taobao trong đợt kho!');
      return;
    }

    const isPostpaid = Boolean(batchForm.postpaidWeight);
    const kg = Number(batchForm.totalKg) || 0;
    const priceKg = isPostpaid ? 0 : Number(batchForm.pricePerKg) || 0;
    const localShip = Number(batchForm.localShipVnd) || 0;
    const totalFee = Math.round(kg * priceKg + localShip);

    const affectedOrders = appData.orders.filter((o) => trks.includes(o.cnTracking));
    const perOrderFee =
      affectedOrders.length > 0 ? Math.round(totalFee / affectedOrders.length) : 0;

    const batchId = 'batch_' + Date.now();
    const newBatch = {
      id: batchId,
      name: batchForm.batchName.trim() || `Đợt kho ${new Date().toLocaleDateString('vi-VN')}`,
      createdAt: new Date().toISOString().slice(0, 10),
      totalKg: kg,
      pricePerKg: priceKg,
      localShipVnd: localShip,
      totalFeeVnd: totalFee,
      postpaidWeight: isPostpaid,
      cnTrackings: trks,
      orderIds: affectedOrders.map((o) => o.id),
      checkedOut: false
    };

    const updatedOrders = appData.orders.map((o) =>
      trks.includes(o.cnTracking)
        ? {
            ...o,
            batchId,
            vnShippingCostVnd: perOrderFee,
            postpaidWeight: isPostpaid || Boolean(o.postpaidWeight),
            status: 'shipping_cn'
          }
        : o
    );

    updateAppData({
      ...appData,
      batches: [newBatch, ...appData.batches],
      orders: updatedOrders
    });

    setBatchForm({
      batchName: '',
      totalKg: '',
      pricePerKg: '20000',
      localShipVnd: '0',
      postpaidWeight: false,
      selectedCnTrackings: []
    });
    showToast(
      isPostpaid
        ? 'Đã tạo đợt kho (Phí cân trả sau)!'
        : `Đã tạo đợt kho & chia đều ${formatVND(perOrderFee)}/đơn!`
    );
  };

  const confirmDeleteBatch = () => {
    if (!deleteBatchTarget) return;
    const targetId = deleteBatchTarget.id;

    const updatedBatches = appData.batches.filter((b) => b.id !== targetId);
    const updatedOrders = appData.orders.map((o) =>
      o.batchId === targetId
        ? {
            ...o,
            batchId: '',
            vnShippingCostVnd: 0,
            status: o.status === 'shipping_cn' ? 'ordered_cn' : o.status
          }
        : o
    );

    updateAppData({
      ...appData,
      batches: updatedBatches,
      orders: updatedOrders
    });

    if (viewBatchModal?.id === targetId) setViewBatchModal(null);
    if (checkoutModalBatch?.id === targetId) setCheckoutModalBatch(null);
    setDeleteBatchTarget(null);
    showToast(`Đã xóa đợt kho "${deleteBatchTarget.name}"!`);
  };

  const openCheckoutModal = (batch) => {
    setCheckoutModalBatch(batch);
    setVerifiedTrackings(batch.cnTrackings || []);
  };

  const handleConfirmBatchCheckout = () => {
    if (!checkoutModalBatch) return;
    const updatedOrders = appData.orders.map((o) =>
      verifiedTrackings.includes(o.cnTracking) && o.status === 'shipping_cn'
        ? { ...o, status: 'arrived_vn' }
        : o
    );
    const updatedBatches = appData.batches.map((b) =>
      b.id === checkoutModalBatch.id ? { ...b, checkedOut: true, verifiedTrackings } : b
    );
    updateAppData({
      ...appData,
      orders: updatedOrders,
      batches: updatedBatches
    });
    setCheckoutModalBatch(null);
    showToast('Đã xác nhận kiểm đếm & cập nhật hàng Có sẵn cho CTV!');
  };

  const readyToShipOrders = useMemo(() => {
    return appData.orders.filter((o) => ['arrived_vn', 'keep'].includes(o.status));
  }, [appData.orders]);

  const pendingPackingOrders = useMemo(() => {
    return appData.orders.filter(
      (o) =>
        Boolean(o.spxTracking) &&
        !o.packedDone &&
        !['shipped_done', 'cancelled'].includes(o.status)
    );
  }, [appData.orders]);

  const calculatedPrintCod = useMemo(() => {
    const base = Number(customCodVnd) || 0;
    const fee = Number(shipFeeInput) || 0;
    return shippingPayer === 'customer' ? base + fee : Math.max(0, base - fee);
  }, [customCodVnd, shipFeeInput, shippingPayer]);

  const buildLabelPreviewFromOrder = (order, overrideSpx, overrideCod, overrideFee, overridePayer) => {
    const bundledIds = order.bundledOrderIds || [];
    const bundledOrdersList = appData.orders.filter((o) => bundledIds.includes(o.id));

    let combinedItems = `#${order.code} - ${order.productName} ${formatOrderQuantityBadge(
      order.productName,
      order.quantity
    )}`;
    bundledOrdersList.forEach((bOrd) => {
      combinedItems += `\n#${bOrd.code} - ${bOrd.productName} ${formatOrderQuantityBadge(
        bOrd.productName,
        bOrd.quantity
      )}`;
    });

    let totalCod = Number(order.codVnd) || 0;
    bundledOrdersList.forEach((bOrd) => {
      totalCod += Number(bOrd.codVnd) || 0;
    });

    const finalCod = overrideCod !== undefined ? overrideCod : totalCod;

    return {
      orderId: order.id,
      spxCode: overrideSpx || order.spxTracking,
      receiverName: order.customerName,
      receiverPhone: order.customerPhone,
      receiverAddress: order.customerAddress || 'Nhận tại cửa hàng / Địa chỉ đã xác nhận',
      itemsSummary: combinedItems,
      codAmount: finalCod,
      shipFee: overrideFee !== undefined ? overrideFee : Number(order.shopShipFeeVnd) || 0,
      shippingPayer: overridePayer || order.shippingPayer || 'customer',
      postpaidWeight:
        Boolean(order.postpaidWeight) || bundledOrdersList.some((b) => b.postpaidWeight)
    };
  };

  const handleGenerateA6Label = (e) => {
    e.preventDefault();
    const target = appData.orders.find((o) => o.id === selectedPrintOrderId);
    if (!target) {
      showToast('Vui lòng chọn đơn hàng cần trả!');
      return;
    }

    const spxCode =
      vnDomesticTrackingInput.trim().toUpperCase() ||
      `SPXVN06${Math.floor(100000 + Math.random() * 900000)}`;
    const shipFee = Number(shipFeeInput) || 0;

    setActiveLabelPreview(
      buildLabelPreviewFromOrder(target, spxCode, calculatedPrintCod, shipFee, shippingPayer)
    );

    const updatedOrders = appData.orders.map((o) =>
      o.id === target.id
        ? {
            ...o,
            spxTracking: spxCode,
            shippingPayer,
            shopShipFeeVnd: shippingPayer === 'shop' ? shipFee : 0,
            packedDone: false
          }
        : o
    );

    updateAppData({
      ...appData,
      orders: updatedOrders
    });

    setSelectedPrintOrderId('');
    setVnDomesticTrackingInput('');
    showToast(`Đã tạo tem A6 (${spxCode}) cho đơn gom! Hãy tải ảnh tem hoặc in.`);
  };

  const handleConfirmPackedAndHandover = (order) => {
    const bundledIds = order.bundledOrderIds || [];
    const updatedOrders = appData.orders.map((o) => {
      if (o.id === order.id || bundledIds.includes(o.id)) {
        return {
          ...o,
          packedDone: true,
          status: 'shipped_done',
          completedAt: Date.now()
        };
      }
      return o;
    });

    updateAppData({
      ...appData,
      orders: updatedOrders
    });
    showToast(`Đã xác nhận gói xong & bàn giao đơn gom #${order.code} (và các đơn gộp chung)!`);
  };

  const handleAdminQuickCreateShipping = (order) => {
    setSelectedPrintOrderId(order.id);
    const bundledIds = order.bundledOrderIds || [];
    const bundledOrders = appData.orders.filter((o) => bundledIds.includes(o.id));
    let totalCod = Number(order.codVnd) || 0;
    bundledOrders.forEach((b) => {
      totalCod += Number(b.codVnd) || 0;
    });

    setCustomCodVnd(String(totalCod));
    setVnDomesticTrackingInput(order.spxTracking || '');
    setActiveTab('shipping');
  };

  const handleCreateCtv = (e) => {
    e.preventDefault();
    const uname = newCtvForm.username.trim().toLowerCase();
    const name = newCtvForm.name.trim();
    if (!uname || !name || !newCtvForm.password.trim()) return;

    if (appData.ctvs.some((c) => c.username.toLowerCase() === uname)) {
      showToast('Tên đăng nhập CTV đã tồn tại!');
      return;
    }

    const created = {
      id: 'ctv_' + Date.now(),
      name,
      username: uname,
      password: newCtvForm.password.trim(),
      bankName: '',
      bankAccount: '',
      bankHolder: '',
      active: true
    };

    updateAppData({
      ...appData,
      ctvs: [...appData.ctvs, created]
    });

    setNewCtvForm({ name: '', username: '', password: '' });
    showToast(`Đã tạo tài khoản CTV ${created.name}!`);
  };

  const confirmDeleteCtv = () => {
    if (!deleteCtvTarget) return;
    const updatedCtvs = appData.ctvs.filter((c) => c.id !== deleteCtvTarget.id);
    updateAppData({
      ...appData,
      ctvs: updatedCtvs
    });
    showToast(`Đã xóa tài khoản CTV ${deleteCtvTarget.name}!`);
    setDeleteCtvTarget(null);
  };

  const handleUploadPayoutBill = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploadedUrl = await uploadImageSmart(file);
    setPayoutBillBase64(uploadedUrl);
  };

  const confirmCommissionPayout = () => {
    if (!payoutModal) return;
    const { orderIds } = payoutModal;
    const updatedOrders = appData.orders.map((o) =>
      orderIds.includes(o.id)
        ? {
            ...o,
            commissionPaid: true,
            commissionBillImage: payoutBillBase64 || o.commissionBillImage
          }
        : o
    );
    updateAppData({ ...appData, orders: updatedOrders });
    setPayoutModal(null);
    setPayoutBillBase64('');
    showToast('Đã xác nhận thanh toán hoa hồng & gửi bill cho CTV!');
  };

  const handleSaveCtvBank = (e) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'ctv') return;
    const updatedCtvs = appData.ctvs.map((c) =>
      c.id === currentUser.id ||
      (c.username &&
        currentUser.username &&
        c.username.toLowerCase() === currentUser.username.toLowerCase()) ||
      (c.name && currentUser.name && c.name.toLowerCase() === currentUser.name.toLowerCase())
        ? {
            ...c,
            bankName: bankForm.bankName.trim(),
            bankHolder: bankForm.bankHolder.trim().toUpperCase(),
            bankAccount: bankForm.bankAccount.trim()
          }
        : c
    );
    updateAppData({ ...appData, ctvs: updatedCtvs });
    showToast('Đã lưu thông tin tài khoản ngân hàng!');
  };

  const validFinancialOrders = useMemo(() => {
    return appData.orders.filter((o) => {
      if (o.status === 'cancelled') return false;
      if (taxMonthFilter !== 'all' && !String(o.createdAt || '').startsWith(taxMonthFilter)) {
        return false;
      }
      if (excludePersonalOrders && (Number(o.salePriceVnd) || 0) === 0) {
        return false;
      }
      return true;
    });
  }, [appData.orders, taxMonthFilter, excludePersonalOrders]);

  const financialSummary = useMemo(() => {
    const rate = Number(appData.exchangeRate) || 3550;
    let totalRevenue = 0;
    let totalCost = 0;

    validFinancialOrders.forEach((o) => {
      const rev = Number(o.salePriceVnd) || 0;
      const goodsCost =
        (Number(o.directCostVnd) || 0) + Math.round((Number(o.costCny) || 0) * rate);
      const batchShip = Number(o.vnShippingCostVnd) || 0;
      const shopShip = Number(o.shopShipFeeVnd) || 0;
      totalRevenue += rev;
      totalCost += goodsCost + batchShip + shopShip;
    });

    const tax15 = Math.round(totalRevenue * 0.015);
    const netProfit = totalRevenue - totalCost - tax15;
    return { totalRevenue, totalCost, tax15, netProfit };
  }, [validFinancialOrders, appData.exchangeRate]);

  const handleExportTaxCSV = () => {
    const rate = Number(appData.exchangeRate) || 3550;
    const headers = [
      'Ma Don',
      'Ngay',
      'Khach Hang',
      'San Pham',
      'Doanh Thu (VND)',
      'Gia Von Hang + Kho + Ship (VND)',
      'Thue Khoan 1.5% (VND)',
      'Lai Thuc Te (VND)'
    ];
    const rows = validFinancialOrders.map((o) => {
      const rev = Number(o.salePriceVnd) || 0;
      const cost =
        (Number(o.directCostVnd) || 0) +
        Math.round((Number(o.costCny) || 0) * rate) +
        (Number(o.vnShippingCostVnd) || 0) +
        (Number(o.shopShipFeeVnd) || 0);
      const tax = Math.round(rev * 0.015);
      const profit = rev - cost - tax;
      return [
        o.code,
        o.createdAt,
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        `"${(o.productName || '').replace(/"/g, '""')}"`,
        rev,
        cost,
        tax,
        profit
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BaoCaoThue_SerenadeOrder_${taxMonthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file Excel kê khai thuế (.CSV)!');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-orange-50 via-white to-amber-50 flex flex-col items-center justify-center p-4 space-y-5">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-orange-100 p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 bg-gradient-to-tr from-orange-600 to-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg mb-3">
              <Package className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight notranslate" translate="no">
              ordertaobao.pro
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Hệ thống quản lý đặt hàng, vận đơn & đối soát tập trung
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                Tên đăng nhập
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Nhập tên tài khoản..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-orange-500 outline-none notranslate"
                translate="no"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                Mật khẩu
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Đăng nhập hệ thống
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
            <span>Đồng bộ đám mây: {dbReady ? 'Sẵn sàng' : 'Đang kết nối...'}</span>
            <span className="notranslate" translate="no">© 2026 Serenade Order</span>
          </div>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl shadow-lg border border-orange-100 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-gray-900">
                Dành cho khách: Tra cứu đơn hàng
              </h2>
              <p className="text-[11px] text-gray-500">
                Nhập SĐT và Mã đơn hàng (VD: 2601, 2602...) để kiểm tra hành trình
              </p>
            </div>
          </div>

          <form onSubmit={handleGuestLookup} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                  Số điện thoại *
                </label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="VD: 0912345678"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                  Mã đơn hàng *
                </label>
                <input
                  type="text"
                  required
                  value={guestOrderCode}
                  onChange={(e) => setGuestOrderCode(e.target.value)}
                  placeholder="VD: 2601"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono uppercase focus:ring-2 focus:ring-orange-500 outline-none notranslate"
                  translate="no"
                />
              </div>
            </div>

            {guestLookupError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{guestLookupError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs shadow transition flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" /> Tra Cứu Đơn Hàng
            </button>
          </form>

          {guestLookupResult && (() => {
            const { matchedOrder, completedHistory } = guestLookupResult;
            const statusObj =
              ORDER_STATUSES.find((s) => s.id === matchedOrder.status) || ORDER_STATUSES[0];

            return (
              <div className="pt-3 border-t border-gray-200 space-y-4">
                <div className="p-3.5 rounded-2xl bg-orange-50/60 border border-orange-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-gray-900 text-white font-mono font-bold notranslate" translate="no">
                      #{matchedOrder.code}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusObj.color}`}>
                      {statusObj.label}
                    </span>
                  </div>

                  <div className="font-bold text-sm text-gray-900 whitespace-pre-line notranslate" translate="no">
                    {matchedOrder.productName}{' '}
                    <span className="text-orange-600">
                      {formatOrderQuantityBadge(matchedOrder.productName, matchedOrder.quantity)}
                    </span>
                  </div>

                  {matchedOrder.postpaidWeight && (
                    <div className="inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-bold">
                      Lưu ý: Đơn phí cân trả sau
                    </div>
                  )}

                  <div className="space-y-1 text-gray-700 border-t border-orange-200/70 pt-2">
                    <div className="notranslate" translate="no">
                      <span className="text-gray-500">Người đặt: </span>
                      <strong>{matchedOrder.customerName}</strong> — {matchedOrder.customerPhone}
                    </div>
                    <div>
                      <span className="text-gray-500">Địa chỉ: </span>
                      <span>{matchedOrder.customerAddress || 'Đang cập nhật'}</span>
                    </div>
                    {matchedOrder.spxTracking && (
                      <div className="notranslate" translate="no">
                        <span className="text-gray-500">Mã vận đơn VN: </span>
                        <strong className="font-mono text-indigo-700">{matchedOrder.spxTracking}</strong>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-orange-200/70 text-center">
                    <div className="bg-white p-2 rounded-xl border border-gray-200">
                      <div className="text-[10px] text-gray-500">Tổng đơn</div>
                      <div className="font-extrabold text-gray-900">
                        {formatVND(matchedOrder.salePriceVnd)}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-emerald-200">
                      <div className="text-[10px] text-emerald-700">Đã thanh toán</div>
                      <div className="font-extrabold text-emerald-700">
                        {formatVND(matchedOrder.depositVnd)}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-orange-200">
                      <div className="text-[10px] text-orange-700">Còn lại</div>
                      <div className="font-extrabold text-orange-600">
                        {formatVND(matchedOrder.codVnd)}
                      </div>
                    </div>
                  </div>
                </div>

                {completedHistory.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-gray-600 uppercase">
                      Các đơn đã hoàn thành trước đó ({completedHistory.length} đơn):
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {completedHistory.map((oldOrd) => (
                        <div
                          key={oldOrd.id}
                          className="p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-gray-900 notranslate" translate="no">
                              #{oldOrd.code} • {oldOrd.productName} {formatOrderQuantityBadge(oldOrd.productName, oldOrd.quantity)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                              Đã trả hàng
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-600 flex flex-wrap items-center justify-between gap-1">
                            <span>
                              Cọc: <strong>{formatVND(oldOrd.depositVnd)}</strong> • Thanh toán:{' '}
                              <strong>{formatVND(oldOrd.codVnd)}</strong>
                            </span>
                            {oldOrd.spxTracking && (
                              <span className="font-mono font-bold text-indigo-700 notranslate" translate="no">
                                MVĐ: {oldOrd.spxTracking}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  const readyStockAvailableCount = (appData.readyStock || []).filter(
    (i) => (Number(i.quantity) || 0) > 0
  ).length;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-gray-50 text-gray-800 pb-14">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-a6-label, #printable-a6-label * { visibility: visible; }
          #printable-a6-label {
            position: fixed;
            left: 0;
            top: 0;
            width: 105mm;
            min-height: 148mm;
            margin: 0;
            padding: 6mm;
            border: 2px solid #000 !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 max-w-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white shadow shrink-0">
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="font-extrabold text-sm sm:text-lg text-gray-900 tracking-tight truncate notranslate" translate="no">
                ordertaobao.pro
              </span>
              <span
                className={`hidden xs:inline-flex sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : syncStatus === 'error'
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {syncStatus === 'synced'
                  ? 'Trực tuyến'
                  : syncStatus === 'error'
                  ? 'Đầy ảnh'
                  : 'Đồng bộ'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[11px] sm:text-xs font-semibold text-orange-800 notranslate" translate="no">
              {currentUser.role === 'admin' ? (
                <ShieldCheck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              )}
              <span className="max-w-[75px] sm:max-w-[140px] truncate">{currentUser.name}</span>
            </div>

            <button
              onClick={handleLogout}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-[11px] sm:text-xs font-semibold text-gray-700 flex items-center gap-1 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Thoát</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-2 sm:px-6 flex overflow-x-auto no-scrollbar border-t border-gray-100">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'orders'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Package className="w-4 h-4" />
            1. Đơn Hàng
          </button>

          <button
            onClick={() => setActiveTab('ready_stock')}
            className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'ready_stock'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Hàng Sẵn</span>
            {readyStockAvailableCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                {readyStockAvailableCount}
              </span>
            )}
          </button>

          {currentUser.role === 'ctv' && (
            <button
              onClick={() => setActiveTab('ctv_income')}
              className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
                activeTab === 'ctv_income'
                  ? 'border-orange-600 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              Lương & NH
            </button>
          )}

          {currentUser.role === 'admin' && (
            <>
              <button
                onClick={() => setActiveTab('batches')}
                className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'batches'
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Truck className="w-4 h-4" />
                2. Đợt Kho
              </button>

              <button
                onClick={() => setActiveTab('shipping')}
                className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'shipping'
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Printer className="w-4 h-4" />
                3. Trả Hàng & A6
              </button>

              <button
                onClick={() => setActiveTab('ctv_admin')}
                className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'ctv_admin'
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Users className="w-4 h-4" />
                4. CTV
              </button>

              <button
                onClick={() => setActiveTab('finance')}
                className={`px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition flex items-center gap-1.5 ${
                  activeTab === 'finance'
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                5. Báo Cáo
              </button>
            </>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-3 sm:px-6 pt-4 space-y-5">
        {activeTab === 'orders' && (
          <>
            {/* HỘP THÔNG BÁO TỔNG QUAN ĐƠN HÀNG (THAY THẾ FORM DÁN MVĐ CŨ) */}
            <div className="bg-white rounded-2xl border border-orange-200 shadow-sm p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-xs sm:text-sm text-gray-900">
                    Thông báo trạng thái đơn hiện tại
                  </span>
                </div>

                {currentUser.role === 'admin' && (
                  <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl">
                    <RefreshCw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="text-[11px] font-bold text-amber-900">1 ¥ =</span>
                    <input
                      type="number"
                      value={appData.exchangeRate}
                      onChange={(e) =>
                        updateAppData({
                          ...appData,
                          exchangeRate: Number(e.target.value) || 3550
                        })
                      }
                      className="w-20 px-2 py-0.5 rounded-lg border border-amber-300 bg-white text-xs font-extrabold text-amber-900 text-right"
                    />
                    <span className="text-[11px] font-bold text-amber-900">₫</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOrderSubTab('active');
                    setActiveStatusFilter('all');
                  }}
                  className="p-3 rounded-xl bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200 text-left transition flex items-center justify-between"
                >
                  <span className="font-bold text-blue-900">
                    Hiện tại đang có <strong>{overviewStats.waitingCount}</strong> đơn chờ
                  </span>
                  <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setOrderSubTab('adjust')}
                  className="p-3 rounded-xl bg-purple-50/80 hover:bg-purple-100/80 border border-purple-200 text-left transition flex items-center justify-between"
                >
                  <span className="font-bold text-purple-900">
                    Có <strong>{overviewStats.adjustCountTotal}</strong> đơn điều chỉnh
                  </span>
                  <SlidersHorizontal className="w-4 h-4 text-purple-600 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOrderSubTab('active');
                    setActiveStatusFilter('arrived_vn');
                  }}
                  className="p-3 rounded-xl bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200 text-left transition flex items-center justify-between"
                >
                  <span className="font-bold text-emerald-900">
                    Có <strong>{overviewStats.needShipCount}</strong> đơn cần gửi hàng
                  </span>
                  <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                </button>
              </div>
            </div>

            {/* FORM TẠO ĐƠN MỚI CHO CTV */}
            {currentUser.role === 'ctv' && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-5">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-orange-600 text-white font-mono font-bold text-xs notranslate" translate="no">
                      #{nextOrderCode}
                    </span>
                    <h2 className="font-bold text-sm sm:text-base text-gray-900">
                      Tạo Đơn Hàng Mới
                    </h2>
                  </div>
                  <span className="text-xs text-gray-500 notranslate" translate="no">
                    CTV: <strong>{currentUser.name}</strong>
                  </span>
                </div>

                <form onSubmit={handleCreateOrderCTV} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Tên khách hàng *
                      </label>
                      <input
                        type="text"
                        required
                        value={newOrder.customerName}
                        onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                        placeholder="VD: Nguyễn Thu Hà"
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                        translate="no"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Số điện thoại khách
                      </label>
                      <input
                        type="tel"
                        value={newOrder.customerPhone}
                        onChange={(e) => setNewOrder({ ...newOrder, customerPhone: e.target.value })}
                        placeholder="09xx..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Địa chỉ giao hàng
                      </label>
                      <input
                        type="text"
                        value={newOrder.customerAddress}
                        onChange={(e) => setNewOrder({ ...newOrder, customerAddress: e.target.value })}
                        placeholder="Số nhà, đường, phường/xã..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(newOrder.items || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-orange-50/40 border border-orange-200/80 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-orange-700 uppercase">
                            Món #{idx + 1}
                          </span>
                          {newOrder.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProductSection(idx)}
                              className="text-[11px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-red-50 transition"
                            >
                              <Trash2 className="w-3 h-3" /> Xóa món này
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                              Sản phẩm {idx + 1} (Tên + Size/Màu) {idx === 0 ? '*' : ''}
                            </label>
                            <input
                              type="text"
                              required={idx === 0}
                              value={item.name}
                              onChange={(e) =>
                                handleUpdateProductSection(idx, 'name', e.target.value)
                              }
                              placeholder="VD: Áo khoác Tweed (Kem - Size S)"
                              className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs notranslate"
                              translate="no"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                              Link sản phẩm {idx + 1}
                            </label>
                            <input
                              type="text"
                              value={item.link}
                              onChange={(e) =>
                                handleUpdateProductSection(idx, 'link', e.target.value)
                              }
                              placeholder="https://item.taobao.com/item.htm?id=..."
                              className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-mono notranslate"
                              translate="no"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <div>
                      <button
                        type="button"
                        onClick={handleAddProductSection}
                        className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-dashed border-orange-400 font-bold text-xs flex items-center gap-1.5 transition"
                      >
                        <Plus className="w-4 h-4" /> Thêm sản phẩm
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                        Giá bán tổng đơn (VNĐ) *
                      </label>
                      <input
                        type="number"
                        required
                        value={newOrder.salePriceVnd}
                        onChange={(e) => setNewOrder({ ...newOrder, salePriceVnd: e.target.value })}
                        placeholder="VD: 350000"
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-emerald-700 uppercase mb-1">
                        Khách đã cọc (VNĐ)
                      </label>
                      <input
                        type="number"
                        value={newOrder.depositVnd}
                        onChange={(e) => setNewOrder({ ...newOrder, depositVnd: e.target.value })}
                        placeholder="VD: 150000"
                        className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white text-xs font-bold text-emerald-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-purple-700 uppercase mb-1">
                        Hoa hồng CTV (VNĐ)
                      </label>
                      <input
                        type="number"
                        value={newOrder.commissionVnd}
                        onChange={(e) => setNewOrder({ ...newOrder, commissionVnd: e.target.value })}
                        placeholder="VD: 35000"
                        className="w-full px-3 py-2 rounded-xl border border-purple-300 bg-white text-xs font-bold text-purple-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-orange-700 uppercase mb-1">
                        Phần còn lại (Tự tính)
                      </label>
                      <div className="w-full px-3 py-2 rounded-xl border border-orange-200 bg-orange-50 text-xs font-extrabold text-orange-700">
                        {formatVND(computedRemainingCod)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 rounded-2xl">
                    <input
                      id="ctv_postpaid_weight"
                      type="checkbox"
                      checked={Boolean(newOrder.postpaidWeight)}
                      onChange={(e) =>
                        setNewOrder({ ...newOrder, postpaidWeight: e.target.checked })
                      }
                      className="rounded text-amber-600 w-4 h-4"
                    />
                    <label
                      htmlFor="ctv_postpaid_weight"
                      className="text-xs font-bold text-amber-900 cursor-pointer"
                    >
                      Đơn phí cân trả sau (Khách thanh toán cước cân khi nhận hàng)
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="border-2 border-dashed border-gray-300 rounded-2xl p-3 text-center bg-gray-50 overflow-hidden">
                      <label className="cursor-pointer block">
                        <Upload className="mx-auto text-gray-400 mb-1 w-5 h-5" />
                        <span className="text-xs font-semibold text-gray-600">
                          Upload ảnh sản phẩm (Tối đa 4 ảnh)
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleMultiProductImageUpload}
                          className="hidden"
                        />
                      </label>
                      {newOrder.productImages && newOrder.productImages.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2.5 justify-center">
                          {newOrder.productImages.map((img, idx) => (
                            <div
                              key={idx}
                              className="relative w-14 h-14 rounded-xl overflow-hidden border border-gray-200 shrink-0"
                            >
                              <img
                                src={img}
                                alt="SP"
                                onClick={() => setPreviewImage(img)}
                                className="w-full h-full object-cover cursor-pointer"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="border-2 border-dashed border-gray-300 rounded-2xl p-3 text-center bg-gray-50 overflow-hidden">
                      <label className="cursor-pointer block">
                        <ImageIcon className="mx-auto text-gray-400 mb-1 w-5 h-5" />
                        <span className="text-xs font-semibold text-gray-600">
                          Upload ảnh Bill cọc (Chỉ 1 ảnh)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadDepositBill}
                          className="hidden"
                        />
                      </label>
                      {newOrder.depositBillImage && (
                        <div className="mt-2.5 flex justify-center">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-emerald-300 shrink-0">
                            <img
                              src={newOrder.depositBillImage}
                              alt="Bill"
                              onClick={() => setPreviewImage(newOrder.depositBillImage)}
                              className="w-full h-full object-cover cursor-pointer"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Ghi chú đơn hàng
                    </label>
                    <input
                      type="text"
                      value={newOrder.note}
                      onChange={(e) => setNewOrder({ ...newOrder, note: e.target.value })}
                      placeholder="Ghi chú thêm về màu sắc, lưu ý giao hàng..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Lưu Đơn Hàng #{nextOrderCode}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* DANH SÁCH ĐƠN HÀNG + LỌC NHANH CTV + TÌNH TRẠNG ĐƠN + Ô GẮN MVĐ TRÊN TỪNG ĐƠN */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-3.5 sm:p-4 border-b border-gray-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <button
                      onClick={() => setOrderSubTab('active')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                        orderSubTab === 'active'
                          ? 'bg-orange-600 text-white shadow-sm'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" /> Đang chờ ({activeCount})
                    </button>

                    <button
                      onClick={() => setOrderSubTab('adjust')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                        orderSubTab === 'adjust'
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Điều chỉnh ({adjustCount})
                    </button>

                    <button
                      onClick={() => setOrderSubTab('done')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                        orderSubTab === 'done'
                          ? 'bg-gray-800 text-white shadow-sm'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn thành ({doneCount})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentUser.role === 'admin' && (
                      <select
                        value={filterCtv}
                        onChange={(e) => setFilterCtv(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white notranslate"
                        translate="no"
                      >
                        <option value="all">Tất cả CTV</option>
                        {appData.ctvs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm mã đơn, khách, SP, MVĐ..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 text-xs"
/>

                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: `Tất cả (${activeStatusCounts.all})`, activeStyle: 'bg-gray-900 text-white border-gray-900' },
                      { id: 'pending', label: `Chờ đặt (${activeStatusCounts.pending})`, activeStyle: 'bg-gray-700 text-white border-gray-700' },
                      { id: 'ordered_cn', label: `Đã đặt (${activeStatusCounts.ordered_cn})`, activeStyle: 'bg-blue-600 text-white border-blue-600' },
                      { id: 'shipping_cn', label: `Xuất kho (${activeStatusCounts.shipping_cn})`, activeStyle: 'bg-orange-600 text-white border-orange-600' },
                      { id: 'arrived_vn', label: `Có sẵn (${activeStatusCounts.arrived_vn})`, activeStyle: 'bg-emerald-600 text-white border-emerald-600' }
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setActiveStatusFilter(pill.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap transition ${
                          activeStatusFilter === pill.id
                            ? pill.activeStyle
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {visibleOrders.length === 0 ? (
                  <div className="p-10 text-center text-xs text-gray-400">
                    Chưa có đơn hàng nào trong mục này.
                  </div>
                ) : (
                  visibleOrders.map((order) => {
                    const statusObj =
                      ORDER_STATUSES.find((s) => s.id === order.status) || ORDER_STATUSES[0];
                    const bundledIds = order.bundledOrderIds || [];
                    const bundledOrders = appData.orders.filter((o) => bundledIds.includes(o.id));

                    const isCtvReadyToShip =
                      Boolean(order.customerPhone) &&
                      Boolean(order.customerAddress) &&
                      (String(order.note || '').includes('CTV báo giao ngay') ||
                        order.status === 'arrived_vn');

                    const currentDraftTrk =
                      quickCnDrafts[order.id] !== undefined
                        ? quickCnDrafts[order.id]
                        : order.cnTracking || '';

                    return (
                      <div key={order.id} className="p-3.5 sm:p-4 hover:bg-gray-50 transition">
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="flex flex-wrap gap-1.5 shrink-0 max-w-[120px]">
                              {order.productImages && order.productImages.length > 0 ? (
                                order.productImages.map((img, idx) => (
                                  <img
                                    key={idx}
                                    src={img}
                                    alt="SP"
                                    onClick={() => setPreviewImage(img)}
                                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-gray-200 cursor-pointer hover:opacity-90"
                                  />
                                ))
                              ) : (
                                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-[10px] text-gray-400">
                                  No Img
                                </div>
                              )}
                              {order.depositBillImage && (
                                <img
                                  src={order.depositBillImage}
                                  alt="Bill cọc"
                                  onClick={() => setPreviewImage(order.depositBillImage)}
                                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-emerald-400 cursor-pointer hover:opacity-90"
                                  title="Xem ảnh bill cọc / thanh toán"
                                />
                              )}
                              {order.extraPaymentBillImage && (
                                <img
                                  src={order.extraPaymentBillImage}
                                  alt="Bill trả thêm"
                                  onClick={() => setPreviewImage(order.extraPaymentBillImage)}
                                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-blue-400 cursor-pointer hover:opacity-90"
                                  title="Xem ảnh bill khách trả thêm"
                                />
                              )}
                            </div>

                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white font-mono font-bold text-xs notranslate" translate="no">
                                  #{order.code}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 text-[11px] font-bold notranslate" translate="no">
                                  {order.ctvName}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusObj.color}`}
                                >
                                  {statusObj.label}
                                </span>

                                {isOrderReadyToShip(order) &&
                                  order.status !== 'shipped_done' &&
                                  order.status !== 'cancelled' && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-600 text-white shadow-sm">
                                      ĐƠN CẦN GỬI KHÁCH
                                    </span>
                                )} <button type="button"
 
  onClick={() => handleConfirmCtvShipped(order.id)}
  className="px-2 py-0.5 rounded-full text-[11px] font-medium border bg-white hover:bg-slate-50"
>
  {order.ctvReportedShip ? '✓ CTV đã báo gửi' : 'CTV báo gửi'}
</button>


                                {order.postpaidWeight && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                    Phí cân trả sau
                                  </span>
                                )}
                                <span className="text-[11px] text-gray-400">{order.createdAt}</span>
                              </div>

                              <h3 className="font-bold text-sm text-gray-900 whitespace-pre-line break-words notranslate" translate="no">
                                {order.productName}{' '}
                                <span className="text-orange-600 text-xs font-extrabold">
                                  {formatOrderQuantityBadge(order.productName, order.quantity)}
                                </span>
                              </h3>

                              {/* HIỂN THỊ CHI TIẾT CÁC ĐƠN GOM CHUNG TRONG CÙNG 1 KHUNG */}
                              {bundledOrders.length > 0 && (
                                <div className="p-2.5 rounded-2xl bg-indigo-50/90 border border-indigo-200 text-xs space-y-1.5">
                                  <div className="font-extrabold text-indigo-900 flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                    <span>
                                      Gom chung {bundledOrders.length} đơn phụ (1 MVĐ SPX):
                                    </span>
                                  </div>
                                  <div className="space-y-1">
                                    {bundledOrders.map((bOrd) => (
                                      <div
                                        key={bOrd.id}
                                        className="p-2 rounded-xl bg-white border border-indigo-100 flex items-center justify-between gap-2 notranslate"
                                        translate="no"
                                      >
                                        <div className="min-w-0 truncate">
                                          <strong className="text-indigo-900">#{bOrd.code}</strong> —{' '}
                                          {bOrd.productName}
                                        </div>
                                        <div className="text-right shrink-0">
                                          <span className="text-orange-600 font-bold">
                                            {formatVND(bOrd.salePriceVnd)}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {order.sizeColor && (
                                <div className="flex items-start gap-1.5 text-[11px] text-blue-600 font-mono whitespace-pre-line break-all notranslate" translate="no">
                                  <LinkIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{order.sizeColor}</span>
                                </div>
                              )}

                              <p className="text-xs text-gray-600 break-words notranslate" translate="no">
                                <strong>{order.customerName}</strong> •{' '}
                                {order.customerPhone || 'Chưa có SĐT'} •{' '}
                                {order.customerAddress || 'Chưa có địa chỉ'}
                              </p>

                              {/* Ô GẮN MVĐ TRỰC TIẾP NGAY TRÊN ĐƠN (NHƯ WEB HV) */}
                              {currentUser.role === 'admin' && (
                                <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={currentDraftTrk}
                                    onChange={(e) =>
                                      setQuickCnDrafts((prev) => ({
                                        ...prev,
                                        [order.id]: e.target.value
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleQuickAttachCnTracking(order);
                                      }
                                    }}
                                    placeholder="Dán / gắn MVĐ Taobao..."
                                    className="w-44 sm:w-52 px-2.5 py-1 rounded-lg border border-blue-300 bg-blue-50/40 text-[11px] font-mono font-bold text-blue-900 focus:bg-white focus:ring-2 focus:ring-blue-400 outline-none notranslate"
                                    translate="no"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAttachCnTracking(order)}
                                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition"
                                  >
                                    Gắn MVĐ
                                  </button>
                                  {order.cnTracking && (
                                    <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md notranslate" translate="no">
                                      Đã gắn: {order.cnTracking}
                                    </span>
                                  )}
                                </div>
                              )}

                              {currentUser.role !== 'admin' && order.cnTracking && (
                                <p className="text-[11px] font-mono text-blue-700 font-semibold notranslate" translate="no">
                                  MVĐ Taobao: {order.cnTracking}
                                </p>
                              )}

                              {order.spxTracking && (
                                <p className="text-[11px] font-mono text-indigo-700 font-semibold notranslate" translate="no">
                                  MVĐ Trả Khách: {order.spxTracking}
                                </p>
                              )}

                              {order.note && (
                                <p className="text-[11px] text-gray-500 italic">
                                  Ghi chú: {order.note}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col lg:items-end justify-between gap-2 border-t lg:border-t-0 pt-2 lg:pt-0 shrink-0">
                            <div className="text-left lg:text-right text-xs space-y-0.5">
                             <div>
  Bán: <strong className="text-gray-900">{formatVND(order.salePriceVnd)}</strong> • Đã TT:{' '}
  <strong className="text-emerald-700">{formatVND(order.depositVnd)}</strong>
</div>
</div>
                                Còn lại: <strong className="text-orange-600">{formatVND(order.codVnd)}</strong> • HH CTV:{' '}
                                <strong className="text-purple-700">{formatVND(order.commissionVnd)}</strong>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {currentUser.role === 'ctv' && order.status === 'arrived_vn' && (
                                <>
                                  <button
                                    onClick={() => {
                                      setBundleModalOrder(order);
                                      setSelectedBundleOrderIds(order.bundledOrderIds || []);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 flex items-center gap-1"
                                  >
                                    <Layers className="w-3 h-3" /> Gom đơn
                                  </button>
                                  <button
                                    onClick={() => {
                                      updateOrderField(order.id, { status: 'keep' });
                                      showToast(`Đã chuyển đơn #${order.code} sang Keep!`);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold hover:bg-purple-100"
                                  >
                                    Báo Keep
                                  </button>
                                  <button
                                    onClick={() => openShippingModal(order)}
                                    className="px-2.5 py-1 rounded-lg bg-orange-600 text-white text-[11px] font-bold hover:bg-orange-700"
                                  >
                                    Báo Giao Hàng
                                  </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {currentUser.role === 'ctv' && order.status === 'arrived_vn' && (
                              <>
                                <button
                                  onClick={() => {
                                    setBundleModalOrder(order);
                                    setSelectedBundleOrderIds(order.bundledOrderIds || []);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 flex items-center gap-1"
                                >
                                  <Layers className="w-3 h-3" /> Gom đơn
                                </button>
                                <button
                                  onClick={() => {
                                    updateOrderField(order.id, { status: 'keep' });
                                    showToast(`Đã chuyển đơn #${order.code} sang Keep!`);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold hover:bg-purple-100"
                                >
                                  Báo Keep
                                </button>
                                <button
                                  onClick={() => openShippingModal(order)}
                                  className="px-2.5 py-1 rounded-lg bg-orange-600 text-white text-[11px] font-bold hover:bg-orange-700"
                                >
                                  Báo Giao Hàng
                                </button>
                              </>
                            )}

                            {currentUser.role === 'admin' && (
                              <>
                                {isCtvReadyToShip &&
                                  order.status !== 'shipped_done' &&
                                  order.status !== 'cancelled' && (
                                    <button
                                      onClick={() => handleAdminQuickCreateShipping(order)}
                                      className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold shadow flex items-center gap-1"
                                      title="Tạo đơn & in tem A6 ngay cho đơn này"
                                    >
                                      <Printer className="w-3.5 h-3.5" /> Tạo đơn ngay
                                    </button>
                                  )}

                                <button
                                  onClick={() => {
                                    setBundleModalOrder(order);
                                    setSelectedBundleOrderIds(order.bundledOrderIds || []);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 flex items-center gap-1"
                                  title="Gom nhiều đơn của khách vào đơn này"
                                >
                                  <Layers className="w-3 h-3" /> Gom đơn
                                </button>

                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    updateOrderField(order.id, { status: e.target.value })
                                  }
                                  className="px-2 py-1 rounded-lg border border-gray-300 bg-white text-[11px] font-bold"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  onClick={() => setEditOrderModal({ ...order })}
                                  className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                                  title="Chỉnh sửa toàn bộ thông tin đơn"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => setDeleteConfirmId(order.id)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                                  title="Xóa đơn hàng"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
            
        {/* TAB HÀNG SẴN */}
        {activeTab === 'ready_stock' && (
          <div className="space-y-6">
            {currentUser.role === 'admin' && (
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-bold text-sm sm:text-base text-gray-900">
                        Thêm Sản Phẩm Vào Kho Hàng Sẵn
                      </h2>
                      <p className="text-[11px] text-gray-500">
                        Hàng dư, khách hủy hoặc nhập sẵn — CTV chỉ thấy Giá bán Admin & có thể tải ảnh gốc nét về đăng bán
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleCreateReadyStockItem} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Tên sản phẩm sẵn *
                      </label>
                      <input
                        type="text"
                        required
                        value={readyStockForm.name}
                        onChange={(e) => setReadyStockForm({ ...readyStockForm, name: e.target.value })}
                        placeholder="VD: Váy trễ vai nơ trắng..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                        translate="no"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Size / Màu / Tình trạng
                      </label>
                      <input
                        type="text"
                        value={readyStockForm.description}
                        onChange={(e) =>
                          setReadyStockForm({ ...readyStockForm, description: e.target.value })
                        }
                        placeholder="VD: Size S, new tag..."
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                        translate="no"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Số lượng sẵn *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={readyStockForm.quantity}
                        onChange={(e) =>
                          setReadyStockForm({ ...readyStockForm, quantity: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-purple-700 uppercase mb-1">
                          Giá vốn (₫)
                        </label>
                        <input
                          type="number"
                          value={readyStockForm.costPriceVnd}
                          onChange={(e) =>
                            setReadyStockForm({ ...readyStockForm, costPriceVnd: e.target.value })
                          }
                          placeholder="150000"
                          className="w-full px-2.5 py-2 rounded-xl border border-purple-300 bg-purple-50/40 text-xs font-bold text-purple-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-orange-700 uppercase mb-1">
                          Giá bán (₫) *
                        </label>
                        <input
                          type="number"
                          required
                          value={readyStockForm.adminSalePriceVnd}
                          onChange={(e) =>
                            setReadyStockForm({
                              ...readyStockForm,
                              adminSalePriceVnd: e.target.value
                            })
                          }
                          placeholder="220000"
                          className="w-full px-2.5 py-2 rounded-xl border border-orange-300 bg-orange-50/40 text-xs font-bold text-orange-800"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-2 border-dashed border-gray-300 rounded-2xl p-3 text-center bg-gray-50">
                    <label className="cursor-pointer block">
                      <Upload className="mx-auto text-gray-400 mb-1 w-5 h-5" />
                      <span className="text-xs font-semibold text-gray-700">
                        {isUploadingReadyImages
                          ? 'Đang tải ảnh chất lượng cao lên kho 25GB...'
                          : 'Upload ảnh chụp thật sản phẩm (Tối đa 4 ảnh - giữ nguyên độ nét gốc)'}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        disabled={isUploadingReadyImages}
                        onChange={handleUploadReadyStockImages}
                        className="hidden"
                      />
                    </label>
                    {readyStockForm.images && readyStockForm.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2.5 justify-center">
                        {readyStockForm.images.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-300"
                          >
                            <img
                              src={img}
                              alt="Hàng sẵn"
                              onClick={() => setPreviewImage(img)}
                              className="w-full h-full object-cover cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setReadyStockForm((prev) => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== idx)
                                }))
                              }
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center text-[10px]"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isUploadingReadyImages}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Lưu Vào Kho Hàng Sẵn
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <div>
                  <h2 className="font-bold text-sm sm:text-base text-gray-900">
                    Danh Sách Hàng Sẵn Tại Kho ({filteredReadyStock.length} mẫu)
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    {currentUser.role === 'admin'
                      ? 'Quản lý tồn kho hàng sẵn, giá vốn và giá bán giao CTV'
                      : 'CTV có thể tải ảnh mẫu nét về đăng bài và bấm "Chốt đơn" (tự nhập hoa hồng)'}
                  </p>
                </div>

                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={readyStockSearch}
                    onChange={(e) => setReadyStockSearch(e.target.value)}
                    placeholder="Tìm tên món, size, màu..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              {filteredReadyStock.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400">
                  Hiện chưa có sản phẩm nào trong Kho Hàng Sẵn.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredReadyStock.map((item) => {
                    const qty = Number(item.quantity) || 0;
                    const isSoldOut = qty <= 0;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-3xl border p-4 flex flex-col justify-between gap-3 transition ${
                          isSoldOut
                            ? 'bg-gray-50 border-gray-200 opacity-75'
                            : 'bg-white border-gray-200 hover:border-orange-300 shadow-sm'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="relative">
                            {item.images && item.images.length > 0 ? (
                              <div className="grid grid-cols-2 gap-1.5">
                                {item.images.map((img, idx) => (
                                  <div
                                    key={idx}
                                    className={`relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 ${
                                      item.images.length === 1 ? 'col-span-2 h-48' : 'h-28'
                                    }`}
                                  >
                                    <img
                                      src={img}
                                      alt={item.name}
                                      onClick={() => setPreviewImage(img)}
                                      className="w-full h-full object-cover cursor-pointer hover:scale-105 transition"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadSharpImage(
                                          img,
                                          `${item.name.replace(/\s+/g, '_')}_${idx + 1}.jpg`
                                        )
                                      }
                                      className="absolute bottom-1.5 right-1.5 px-2 py-1 rounded-lg bg-black/75 hover:bg-black text-white text-[10px] font-bold flex items-center gap-1 shadow"
                                    >
                                      <Download className="w-3 h-3" /> Tải ảnh
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="h-36 rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400">
                                Chưa có ảnh mẫu
                              </div>
                            )}

                            <span
                              className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-sm ${
                                isSoldOut
                                  ? 'bg-red-600 text-white'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {isSoldOut ? 'Đã hết hàng' : `Còn sẵn: ${qty}`}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="font-extrabold text-sm text-gray-900 notranslate" translate="no">
                              {item.name}
                            </h3>
                            {item.description && (
                              <p className="text-xs text-gray-600 notranslate" translate="no">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="p-2.5 rounded-2xl bg-orange-50/70 border border-orange-200/80 flex items-center justify-between text-xs">
                            {currentUser.role === 'admin' && (
                              <div>
                                <div className="text-[10px] text-purple-700 font-semibold">
                                  Giá vốn:
                                </div>
                                <div className="font-extrabold text-purple-800">
                                  {formatVND(item.costPriceVnd)}
                                </div>
                              </div>
                            )}
                            <div className={currentUser.role === 'admin' ? 'text-right' : ''}>
                              <div className="text-[10px] text-orange-700 font-semibold">
                                Giá bán Admin:
                              </div>
                              <div className="font-extrabold text-orange-600 text-sm">
                                {formatVND(item.adminSalePriceVnd)}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                          {currentUser.role === 'ctv' ? (
                            <>
                              {item.images && item.images.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSharpImage(
                                      item.images[0],
                                      `${item.name.replace(/\s+/g, '_')}.jpg`
                                    )
                                  }
                                  className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center gap-1.5"
                                >
                                  <Download className="w-3.5 h-3.5" /> Tải ảnh
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isSoldOut}
                                onClick={() => openCloseReadyOrderModal(item)}
                                className="flex-1 py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                {isSoldOut ? 'Hết hàng' : 'Chốt đơn'}
                              </button>
                            </>
                          ) : (
                            <div className="w-full flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditReadyItemModal({ ...item })}
                                className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteReadyItemTarget(item)}
                                className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'batches' && currentUser.role === 'admin' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5">
              <h2 className="font-bold text-sm sm:text-base text-gray-900 mb-3">
                Tạo Đợt Hàng Kho Trả & Chia Đều Cước Vận Chuyển
              </h2>
              <form onSubmit={handleCreateBatch} className="space-y-4">
                <div className="flex items-center justify-between gap-2 mb-3">
  <span className="text-xs text-gray-500">
    Cần nạp nhanh nhiều MVĐ từ kho?
  </span>
  <button
    type="button"
    onClick={() => setShowPasteMvdModal(true)}
    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shrink-0"
  >
    Dán đoạn MVĐ
  </button>
</div>

{showPasteMvdModal && (
  <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl max-w-md w-full p-4 space-y-3 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm text-gray-900">Dán đoạn MVĐ từ kho</h3>
        <button
          type="button"
          onClick={() => setShowPasteMvdModal(false)}
          className="text-gray-400 hover:text-gray-700 text-base"
        >
          ✕
        </button>
      </div>

      <textarea
        rows={6}
        value={rawWarehouseMsg}
        onChange={(e) => setRawWarehouseMsg(e.target.value)}
        placeholder="Dán nguyên đoạn tin nhắn từ kho (Scan to Note, mã vận đơn, Xuất kho...)"
        className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono"
      />

      <div className="text-xs text-gray-600">
        Tách được <b>{extractWarehouseCodes(rawWarehouseMsg).length}</b> mã vận đơn hợp lệ
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setRawWarehouseMsg('');
            setShowPasteMvdModal(false);
          }}
          className="px-3 py-1.5 rounded-xl border text-xs font-bold"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={() => {
            const codes = extractWarehouseCodes(rawWarehouseMsg);
            if (!codes.length) return alert('Chưa tách được mã vận đơn nào!');
            setAppData((prev: any) => {
              const list = Array.isArray(prev?.orders) ? prev.orders : [];
              const nextOrders = list.map((o: any) => {
                const combinedMvd = `${o.cnTracking || ''} ${o.spxTracking || ''}`.toUpperCase();
                const matched = codes.some((c) => combinedMvd.includes(c));
                return matched && !['shipped_done', 'cancelled', 'Hoàn thành'].includes(o.status)
                  ? { ...o, status: 'shipping_cn' }
                  : o;
              });
              return { ...prev, orders: nextOrders };
            });
            setRawWarehouseMsg('');
            setShowPasteMvdModal(false);
          }}
          className="px-4 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
        >
          Cập nhật Xuất kho
        </button>
      </div>
    </div>
  </div>
)}

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Tên đợt kho
                    </label>
                    <input
                      type="text"
                      value={batchForm.batchName}
                      onChange={(e) => setBatchForm({ ...batchForm, batchName: e.target.value })}
                      placeholder="VD: Đợt kho 25/11"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Tổng cân bao (kg) *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={batchForm.totalKg}
                      onChange={(e) => setBatchForm({ ...batchForm, totalKg: e.target.value })}
                      placeholder="VD: 12.5"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Giá cân (VNĐ/kg) *
                    </label>
                    <input
                      type="number"
                      required={!batchForm.postpaidWeight}
                      disabled={batchForm.postpaidWeight}
                      value={batchForm.postpaidWeight ? '0' : batchForm.pricePerKg}
                      onChange={(e) => setBatchForm({ ...batchForm, pricePerKg: e.target.value })}
                      placeholder="20000"
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold ${
                        batchForm.postpaidWeight
                          ? 'bg-gray-100 border-gray-200 text-gray-400'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Phí ship nội địa (VNĐ)
                    </label>
                    <input
                      type="number"
                      value={batchForm.localShipVnd}
                      onChange={(e) => setBatchForm({ ...batchForm, localShipVnd: e.target.value })}
                      placeholder="VD: 35000"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-amber-50/80 border border-amber-200 px-3.5 py-2.5 rounded-2xl">
                  <input
                    id="batch_postpaid_weight"
                    type="checkbox"
                    checked={Boolean(batchForm.postpaidWeight)}
                    onChange={(e) =>
                      setBatchForm({ ...batchForm, postpaidWeight: e.target.checked })
                    }
                    className="rounded text-amber-600 w-4 h-4"
                  />
                  <label
                    htmlFor="batch_postpaid_weight"
                    className="text-xs font-bold text-amber-900 cursor-pointer"
                  >
                    Đợt phí cân trả sau (Không tính tiền cân vào vốn đợt kho này)
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-2">
                    Chọn các MVĐ Taobao kho vận chuyển báo có trong đợt xuất kho ({batchForm.selectedCnTrackings.length} MVĐ):
                  </label>
                  <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-2xl divide-y divide-gray-100">
                    {availableCnTrackings.length === 0 ? (
                      <div className="p-6 text-center text-xs text-gray-400">
                        Chưa có MVĐ Taobao nào đang chờ xuất kho. Hãy gắn MVĐ trực tiếp trên từng đơn ở Tab 1 trước!
                      </div>
                    ) : (
                      availableCnTrackings.map((item) => {
                        const checked = batchForm.selectedCnTrackings.includes(item.cnTracking);
                        return (
                          <label
                            key={item.cnTracking}
                            className={`flex items-center justify-between p-3 text-xs cursor-pointer hover:bg-gray-50 ${
                              checked ? 'bg-orange-50' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCnTrackingForBatch(item.cnTracking)}
                                className="rounded text-orange-600"
                              />
                              <div>
                                <span className="font-mono font-bold text-blue-700 notranslate" translate="no">
                                  {item.cnTracking}
                                </span>
                                <span className="text-gray-500 ml-2">
                                  (Gồm đơn: {item.orderCodes.map((c) => `#${c}`).join(', ')})
                                </span>
                              </div>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow"
                >
                  Tạo Đợt Xuất Kho & Chia Đều Cước
                </button>
              </form>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3">
              <h3 className="font-bold text-sm text-gray-900">
                Danh Sách Đợt Xuất Kho ({appData.batches.length})
              </h3>
              <div className="space-y-3 max-h-[520px] overflow-y-auto">
                {appData.batches.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">Chưa có đợt kho nào.</p>
                ) : (
                  appData.batches.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => setViewBatchModal(b)}
                      className="p-3.5 rounded-2xl bg-gray-50 hover:bg-orange-50/40 border border-gray-200 hover:border-orange-300 text-xs space-y-2 cursor-pointer transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-gray-900 truncate">{b.name}</span>
                          {b.postpaidWeight && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                              Cân trả sau
                            </span>
                          )}
                        </div>
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] text-gray-400">{b.createdAt}</span>
                          <button
                            type="button"
                            onClick={() => setDeleteBatchTarget(b)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                            title="Xóa đợt xuất kho"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-gray-600">
                        Nặng: <strong>{b.totalKg} kg</strong> • Tổng cước:{' '}
                        <strong className="text-orange-700">
                          {b.postpaidWeight && Number(b.totalFeeVnd) === 0
                            ? 'Trả sau (0 ₫)'
                            : formatVND(b.totalFeeVnd)}
                        </strong>
                      </div>
                      <div className="text-[11px] text-gray-500 font-mono truncate notranslate" translate="no">
                        MVĐ: {b.cnTrackings?.join(', ')}
                      </div>
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setViewBatchModal(b)}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold text-[11px] flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5 text-orange-600" />
                          <span>Xem chi tiết ({b.orderIds?.length || 0} đơn)</span>
                        </button>

                        {b.checkedOut ? (
                          <button
                            type="button"
                            onClick={() => setViewBatchModal(b)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-[11px] flex items-center gap-1 transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Đã xác nhận
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openCheckoutModal(b)}
                            className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm"
                          >
                            <CheckSquare className="w-3.5 h-3.5" /> Check-out kiểm hàng
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shipping' && currentUser.role === 'admin' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
                <h2 className="font-bold text-sm sm:text-base text-gray-900">
                  1. Tạo Mã Vận Đơn & In Tem Khổ A6
                </h2>

                <form onSubmit={handleGenerateA6Label} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Chọn đơn hàng cần trả *
                    </label>
                    <select
                      required
                      value={selectedPrintOrderId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedPrintOrderId(id);
                        const found = appData.orders.find((o) => o.id === id);
                        if (found) {
                          const bundledIds = found.bundledOrderIds || [];
                          const bundledOrders = appData.orders.filter((o) =>
                            bundledIds.includes(o.id)
                          );
                          let totalCod = Number(found.codVnd) || 0;
                          bundledOrders.forEach((b) => {
                            totalCod += Number(b.codVnd) || 0;
                          });

                          setCustomCodVnd(String(totalCod));
                          setVnDomesticTrackingInput(found.spxTracking || '');
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 bg-white text-xs font-semibold notranslate"
                      translate="no"
                    >
                      <option value="">-- Chọn đơn hàng sẵn sàng trả --</option>
                      {readyToShipOrders.map((o) => {
                        const bundledIds = o.bundledOrderIds || [];
                        const bundledOrders = appData.orders.filter((x) =>
                          bundledIds.includes(x.id)
                        );
                        let totalCod = Number(o.codVnd) || 0;
                        bundledOrders.forEach((b) => {
                          totalCod += Number(b.codVnd) || 0;
                        });

                        return (
                          <option key={o.id} value={o.id}>
                            #{o.code} — {o.customerName} — {o.productName}{' '}
                            {bundledIds.length > 0 ? `(Gom ${bundledIds.length} đơn phụ)` : ''} (Tổng COD:{' '}
                            {formatVND(totalCod)})
                            {o.spxTracking ? ` [Đã có MVĐ: ${o.spxTracking}]` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                      Mã vận đơn nội địa VN (Tự sinh nếu để trống)
                    </label>
                    <input
                      type="text"
                      value={vnDomesticTrackingInput}
                      onChange={(e) => setVnDomesticTrackingInput(e.target.value)}
                      placeholder="VD: SPXVN06829104..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono notranslate"
                      translate="no"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-orange-700 uppercase mb-1">
                        Tùy chỉnh tiền thu COD gốc (VNĐ)
                      </label>
                      <input
                        type="number"
                        value={customCodVnd}
                        onChange={(e) => setCustomCodVnd(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-orange-300 bg-orange-50/40 text-xs font-bold text-orange-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Phí ship nội địa (VNĐ)
                      </label>
                      <input
                        type="number"
                        value={shipFeeInput}
                        onChange={(e) => setShipFeeInput(e.target.value)}
                        placeholder="VD: 22000"
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                    <label className="block text-[11px] font-bold text-gray-700 uppercase">
                      Hình thức thanh toán phí ship:
                    </label>
                    <div className="flex flex-wrap gap-4 text-xs">
                      <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                        <input
                          type="radio"
                          name="payer"
                          checked={shippingPayer === 'customer'}
                          onChange={() => setShippingPayer('customer')}
                        />
                        <span>Khách trả ship (COD + Phí ship)</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-red-700">
                        <input
                          type="radio"
                          name="payer"
                          checked={shippingPayer === 'shop'}
                          onChange={() => setShippingPayer('shop')}
                        />
                        <span>Shop trả ship (Trừ phí ship ra)</span>
                      </label>
                    </div>
                    <div className="pt-1 text-xs font-bold text-indigo-700">
                      Tổng thu hộ in trên tem: {formatVND(calculatedPrintCod)}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" /> Tạo & Lưu MVĐ A6 (Chuyển sang Chờ gói)
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 flex flex-col items-center">
                <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="font-bold text-sm text-gray-900">
                    2. Phiếu Vận Đơn Khổ A6 (300 DPI)
                  </h2>
                  {activeLabelPreview && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => exportSharpA6Png(activeLabelPreview, showToast)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                        title="Tải file ảnh PNG siêu nét 300 DPI để in nhiệt không bao giờ bị nhòe"
                      >
                        <Download className="w-3.5 h-3.5" /> Tải Ảnh Tem Siêu Nét
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 shadow"
                      >
                        <Printer className="w-3.5 h-3.5" /> In PDF
                      </button>
                    </div>
                  )}
                </div>

                {activeLabelPreview ? (
                  <div
                    id="printable-a6-label"
                    className="w-full max-w-[360px] border-2 border-gray-900 rounded-2xl p-4 bg-white space-y-3 shadow-md text-gray-900"
                  >
                    <div className="flex flex-col border-b-2 border-gray-900 pb-2.5 gap-2">
                      <div className="flex items-center justify-between">
                        <div className="font-black text-base tracking-tight">EXPRESS A6</div>
                        <div className="text-xs font-bold text-orange-600 notranslate" translate="no">
                          Serenade Order
                        </div>
                      </div>
                      <OfficialLabelCodes value={activeLabelPreview.spxCode} />
                    </div>

                    <div className="text-xs border-b border-dashed border-gray-400 pb-2">
                      <span className="font-bold text-gray-500 uppercase">Người gửi: </span>
                      <strong className="notranslate" translate="no">Serenade Order</strong>
                    </div>

                    <div className="border-b-2 border-gray-900 pb-2.5 space-y-1">
                      <div className="text-[10px] font-bold text-gray-500 uppercase">
                        Người nhận hàng:
                      </div>
                      <div className="font-extrabold text-sm notranslate" translate="no">
                        {activeLabelPreview.receiverName} — {activeLabelPreview.receiverPhone}
                      </div>
                      <div className="text-xs leading-relaxed">
                        {activeLabelPreview.receiverAddress}
                      </div>
                    </div>

                    <div className="border-b border-gray-300 pb-2.5 space-y-1">
                      <div className="text-[10px] font-bold text-gray-500 uppercase">
                        Thông tin sản phẩm gom (Đã gộp đơn):
                      </div>
                      <div className="text-xs font-semibold whitespace-pre-line notranslate" translate="no">
                        {activeLabelPreview.itemsSummary}
                      </div>
                      {activeLabelPreview.postpaidWeight && (
                        <div className="text-[11px] font-bold text-amber-800">
                          * Đơn phí cân trả sau
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="text-[10px] font-bold text-gray-500 uppercase">
                          Tổng tiền thu hộ (COD):
                        </div>
                        <div className="text-xl font-black text-gray-900">
                          {formatVND(activeLabelPreview.codAmount)}
                        </div>
                        {activeLabelPreview.shipFee > 0 && (
                          <div className="text-[10px] text-gray-500">
                            ({activeLabelPreview.shippingPayer === 'customer'
                              ? `Đã cộng ${formatVND(activeLabelPreview.shipFee)} phí ship`
                              : `Đã trừ ${formatVND(activeLabelPreview.shipFee)} phí ship`})
                          </div>
                        )}
                      </div>
                      <div className="px-2.5 py-1 rounded-lg border-2 border-gray-900 text-[10px] font-black uppercase">
                        {activeLabelPreview.shippingPayer === 'shop'
                          ? 'SHOP TRẢ SHIP'
                          : 'KHÁCH TRẢ SHIP'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-72 border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center text-xs text-gray-400 text-center p-4">
                    Chọn đơn hàng gom và bấm "Tạo & Lưu MVĐ A6" để hiển thị tem gộp chung.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 bg-indigo-50/40">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <Box className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">
                      3. Danh Sách Chờ Gói Hàng & Bàn Giao ({pendingPackingOrders.length} đơn)
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      Sau khi in tem và dán lên gói hàng xong, tick <strong>"Đã gói & Bàn giao"</strong> để chuyển đơn (và các đơn gom chung) sang Hoàn thành.
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {pendingPackingOrders.length === 0 ? (
                  <div className="p-8 text-center text-xs text-gray-400">
                    Tất cả đơn có mã vận đơn đều đã được gói hàng xong!
                  </div>
                ) : (
                  pendingPackingOrders.map((ord) => {
                    const bundledIds = ord.bundledOrderIds || [];
                    const bundledOrders = appData.orders.filter((x) => bundledIds.includes(x.id));
                    let totalCod = Number(ord.codVnd) || 0;
                    bundledOrders.forEach((b) => {
                      totalCod += Number(b.codVnd) || 0;
                    });

                    return (
                      <div
                        key={ord.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 transition"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white font-mono font-bold text-xs notranslate" translate="no">
                              #{ord.code}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-mono font-bold text-xs notranslate" translate="no">
                              MVĐ: {ord.spxTracking}
                            </span>
                            <span className="font-bold text-xs text-gray-900 notranslate" translate="no">
                              {ord.customerName} — {ord.customerPhone}
                            </span>
                          </div>
                          <div className="text-xs text-gray-700 whitespace-pre-line notranslate" translate="no">
                            {ord.productName}{' '}
                            <span className="text-orange-600 font-bold">
                              {formatOrderQuantityBadge(ord.productName, ord.quantity)}
                            </span>
                          </div>
                          {bundledOrders.length > 0 && (
                            <div className="text-[11px] text-indigo-700 font-medium">
                              Gom chung: {bundledOrders.map((b) => `#${b.code}`).join(', ')}
                            </div>
                          )}
                          <div className="text-[11px] text-gray-500">
                            Địa chỉ: {ord.customerAddress || 'Chưa cập nhật'} • Tổng COD thu hộ:{' '}
                            <strong className="text-orange-600">{formatVND(totalCod)}</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const lbl = buildLabelPreviewFromOrder(ord);
                              setActiveLabelPreview(lbl);
                              exportSharpA6Png(lbl, showToast);
                            }}
                            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 font-bold text-xs flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" /> Tải Ảnh Tem
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveLabelPreview(buildLabelPreviewFromOrder(ord));
                              setTimeout(() => window.print(), 250);
                            }}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 font-bold text-xs flex items-center gap-1.5"
                          >
                            <Printer className="w-3.5 h-3.5 text-indigo-600" /> In PDF
                          </button>

                          <button
                            type="button"
                            onClick={() => handleConfirmPackedAndHandover(ord)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                          >
                            <CheckSquare className="w-4 h-4" /> Đã gói & Bàn giao
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ctv_admin' && currentUser.role === 'admin' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5">
              <h2 className="font-bold text-sm sm:text-base text-gray-900 mb-3">
                Tạo Tài Khoản Cộng Tác Viên (Cấp 2)
              </h2>
              <form onSubmit={handleCreateCtv} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Tên hiển thị CTV
                  </label>
                  <input
                    type="text"
                    required
                    value={newCtvForm.name}
                    onChange={(e) => setNewCtvForm({ ...newCtvForm, name: e.target.value })}
                    placeholder="VD: Lan Anh"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                    translate="no"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Tên đăng nhập
                  </label>
                  <input
                    type="text"
                    required
                    value={newCtvForm.username}
                    onChange={(e) => setNewCtvForm({ ...newCtvForm, username: e.target.value })}
                    placeholder="VD: lananh"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                    translate="no"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Mật khẩu cấp cho CTV
                  </label>
                  <input
                    type="text"
                    required
                    value={newCtvForm.password}
                    onChange={(e) => setNewCtvForm({ ...newCtvForm, password: e.target.value })}
                    placeholder="VD: 123456"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow"
                >
                  + Tạo Tài Khoản CTV
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appData.ctvs.map((ctv) => {
                const ctvOrders = appData.orders.filter(
                  (o) => isOrderOwnedByCtv(o, ctv) && o.status !== 'cancelled'
                );
                const totalComm = ctvOrders.reduce(
                  (s, o) => s + (Number(o.commissionVnd) || 0),
                  0
                );
                const paidComm = ctvOrders
                  .filter((o) => o.commissionPaid)
                  .reduce((s, o) => s + (Number(o.commissionVnd) || 0), 0);
                const unpaidComm = totalComm - paidComm;
                const unpaidOrders = ctvOrders.filter(
                  (o) => !o.commissionPaid && (Number(o.commissionVnd) || 0) > 0
                );

                return (
                  <div
                    key={ctv.id}
                    className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-base text-gray-900 notranslate" translate="no">
                        {ctv.name}{' '}
                        <span className="text-xs font-normal text-gray-400">
                          (@{ctv.username} / pass: {ctv.password})
                        </span>
                      </h3>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-full bg-gray-100 text-xs font-bold">
                          {ctvOrders.length} đơn
                        </span>
                        <button
                          type="button"
                          onClick={() => setDeleteCtvTarget(ctv)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                          title="Xóa tài khoản CTV"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-2 text-xs">
                      {ctv.bankAccount ? (
                        <div className="notranslate" translate="no">
                          <div className="font-bold text-blue-900">
                            {ctv.bankName} — {ctv.bankAccount}
                          </div>
                          <div className="text-[11px] text-blue-700 uppercase">
                            {ctv.bankHolder}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">
                          CTV chưa cập nhật số tài khoản ngân hàng
                        </span>
                      )}
                      {ctv.bankAccount && (
                        <button
                          onClick={() => handleCopy(ctv.bankAccount, ctv.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] flex items-center gap-1 shrink-0"
                        >
                          {copiedText === ctv.id ? (
                            <>
                              <Check className="w-3 h-3" /> Đã copy
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy STK
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                        <div className="text-emerald-700">Hoa hồng đã thanh toán</div>
                        <div className="font-extrabold text-emerald-800 text-sm">
                          {formatVND(paidComm)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
                        <div className="text-amber-700">Hoa hồng chưa thanh toán</div>
                        <div className="font-extrabold text-amber-800 text-sm">
                          {formatVND(unpaidComm)}
                        </div>
                      </div>
                    </div>

                    {unpaidComm > 0 && (
                      <button
                        onClick={() => {
                          setPayoutModal({
                            ctvObj: ctv,
                            orderIds: unpaidOrders.map((o) => o.id),
                            totalAmount: unpaidComm
                          });
                          setPaidInputAmount(String(unpaidComm));
                        }}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow flex items-center justify-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" /> Thanh Toán Hoa Hồng & Upload Bill
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'finance' && currentUser.role === 'admin' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-bold text-base text-gray-900">
                  Báo Cáo Doanh Thu, Lãi Thực Tế & Kê Khai Thuế
                </h2>
                <p className="text-xs text-gray-500">
                  Loại trừ các đơn đã hủy/hoàn. Tính cả đơn order Taobao và đơn Hàng Sẵn.
                </p>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={excludePersonalOrders}
                    onChange={(e) => setExcludePersonalOrders(e.target.checked)}
                    className="rounded text-orange-600"
                  />
                  <span>Tự động bỏ qua các đơn mua cá nhân (Doanh thu = 0 ₫)</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="month"
                  value={taxMonthFilter === 'all' ? '' : taxMonthFilter}
                  onChange={(e) => setTaxMonthFilter(e.target.value || 'all')}
                  className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                />
                {taxMonthFilter !== 'all' && (
                  <button
                    onClick={() => setTaxMonthFilter('all')}
                    className="px-2.5 py-2 rounded-xl border text-xs font-bold text-gray-600"
                  >
                    Tất cả
                  </button>
                )}
                <button
                  onClick={handleExportTaxCSV}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Xuất File Excel Thuế (.CSV)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm">
                <div className="text-xs text-gray-500 font-semibold">
                  Doanh thu ({validFinancialOrders.length} đơn hợp lệ)
                </div>
                <div className="text-xl font-extrabold text-gray-900 mt-1">
                  {formatVND(financialSummary.totalRevenue)}
                </div>
              </div>

              <div className="bg-purple-50 p-4 rounded-3xl border border-purple-200 shadow-sm">
                <div className="text-xs text-purple-700 font-semibold">
                  Tổng chi phí (Vốn + Cước kho + Ship shop)
                </div>
                <div className="text-xl font-extrabold text-purple-800 mt-1">
                  {formatVND(financialSummary.totalCost)}
                </div>
              </div>

              <div className="bg-red-50 p-4 rounded-3xl border border-red-200 shadow-sm">
                <div className="text-xs text-red-700 font-semibold">Thuế khoán dự tính (1.5%)</div>
                <div className="text-xl font-extrabold text-red-800 mt-1">
                  {formatVND(financialSummary.tax15)}
                </div>
              </div>

              <div className="bg-emerald-50 p-4 rounded-3xl border border-emerald-300 shadow-sm">
                <div className="text-xs text-emerald-800 font-bold">Lãi thực tế</div>
                <div className="text-xl font-extrabold text-emerald-700 mt-1">
                  {formatVND(financialSummary.netProfit)}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ctv_income' && currentUser.role === 'ctv' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5">
              <h2 className="font-bold text-sm sm:text-base text-gray-900 mb-3">
                Cập Nhật Tài Khoản Ngân Hàng Nhận Lương
              </h2>
              <form onSubmit={handleSaveCtvBank} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Tên ngân hàng
                  </label>
                  <input
                    type="text"
                    required
                    value={bankForm.bankName}
                    onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                    placeholder="VD: MB Bank / Vietcombank"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs notranslate"
                    translate="no"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Chủ tài khoản
                  </label>
                  <input
                    type="text"
                    required
                    value={bankForm.bankHolder}
                    onChange={(e) => setBankForm({ ...bankForm, bankHolder: e.target.value })}
                    placeholder="NGUYEN THI LAN ANH"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs uppercase notranslate"
                    translate="no"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Số TKNH
                  </label>
                  <input
                    type="text"
                    required
                    value={bankForm.bankAccount}
                    onChange={(e) => setBankForm({ ...bankForm, bankAccount: e.target.value })}
                    placeholder="0987654321"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow"
                >
                  Lưu Tài Khoản Ngân Hàng
                </button>
              </form>
            </div>

            {(() => {
              const myOrders = appData.orders.filter(
                (o) => isOrderOwnedByCtv(o, currentUser) && o.status !== 'cancelled'
              );
              const totalComm = myOrders.reduce(
                (s, o) => s + (Number(o.commissionVnd) || 0),
                0
              );
              const paidComm = myOrders
                .filter((o) => o.commissionPaid)
                .reduce((s, o) => s + (Number(o.commissionVnd) || 0), 0);
              const unpaidComm = totalComm - paidComm;

              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm">
                      <p className="text-xs text-gray-500 font-semibold">Tổng hoa hồng tích lũy</p>
                      <p className="text-xl font-extrabold text-gray-900 mt-1">
                        {formatVND(totalComm)}
                      </p>
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-3xl border border-emerald-200 shadow-sm">
                      <p className="text-xs text-emerald-700 font-semibold">Đã nhận thanh toán</p>
                      <p className="text-xl font-extrabold text-emerald-800 mt-1">
                        {formatVND(paidComm)}
                      </p>
                    </div>
                    <div className="bg-amber-50 p-4 rounded-3xl border border-amber-200 shadow-sm">
                      <p className="text-xs text-amber-700 font-semibold">Đang chờ thanh toán</p>
                      <p className="text-xl font-extrabold text-amber-800 mt-1">
                        {formatVND(unpaidComm)}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-gray-100 font-bold text-sm">
                      Chi Tiết Hoa Hồng Thanh Toán & Bill Chuyển Khoản
                    </div>
                    <div className="divide-y divide-gray-100">
                      {myOrders.length === 0 ? (
                        <div className="p-8 text-center text-xs text-gray-400">
                          Chưa có dữ liệu hoa hồng.
                        </div>
                      ) : (
                        myOrders.map((o) => (
                          <div
                            key={o.id}
                            className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="notranslate" translate="no">
                              <span className="font-mono font-bold text-gray-900 mr-2">
                                #{o.code}
                              </span>
                              <span className="font-semibold text-gray-800">{o.productName}</span>
                              <span className="text-gray-400 ml-2">({o.createdAt})</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-extrabold text-purple-700">
                                +{formatVND(o.commissionVnd)}
                              </span>
                              {o.commissionPaid ? (
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                  Đã thanh toán
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-bold text-[10px]">
                                  Chờ thanh toán
                                </span>
                              )}
                              {o.commissionBillImage && (
                                <button
                                  onClick={() => setPreviewImage(o.commissionBillImage)}
                                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center gap-1"
                                >
                                  <Eye className="w-3 h-3" /> Xem Bill Admin TT
                                </button>
                              )}
                            </div>
                          </div>
                        )))
                      }
                    </div>
                  </div>
                </>
                );
      {/* MODAL GOM ĐƠN */}
      {bundleModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-gray-900">
                  Gom Đơn Vào Đơn Chính #{bundleModalOrder.code}
                </h3>
                <p className="text-xs text-gray-500">
                  Khách hàng: <strong>{bundleModalOrder.customerName}</strong> (
                  {bundleModalOrder.customerPhone})
                </p>
              </div>
              <button
                onClick={() => setBundleModalOrder(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Chọn các đơn khác của cùng khách hàng này đang ở trạng thái <strong>Có sẵn</strong> hoặc{' '}
              <strong>Keep</strong> để gom chung vào 1 kiện gửi đi (dùng chung 1 MVĐ SPX):
            </p>

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-2xl divide-y divide-gray-100">
              {appData.orders
                .filter(
                  (o) => o.id !== bundleModalOrder.id && ['arrived_vn', 'keep'].includes(o.status)
                )
                .map((o) => {
                  const isSelected = selectedBundleOrderIds.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex items-center justify-between p-3 text-xs cursor-pointer hover:bg-gray-50 ${
                        isSelected ? 'bg-indigo-50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            setSelectedBundleOrderIds((prev) =>
                              prev.includes(o.id)
                                ? prev.filter((id) => id !== o.id)
                                : [...prev, o.id]
                            );
                          }}
                          className="rounded text-indigo-600 w-4 h-4"
                        />
                        <div>
                          <div className="font-bold text-gray-900 notranslate" translate="no">
                            #{o.code} — {o.productName}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Khách: {o.customerName} ({o.customerPhone}) • Còn lại:{' '}
                            {formatVND(o.codVnd)}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setBundleModalOrder(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmBundleOrders}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow"
              >
                Xác Nhận Gom Đơn ({selectedBundleOrderIds.length} đơn phụ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CTV CHỐT ĐƠN HÀNG SẴN */}
      {closeReadyModal && (() => {
        const maxAvail = Math.max(1, Number(closeReadyModal.quantity) || 1);
        const qty = Math.min(Math.max(1, Number(closeReadyForm.quantity) || 1), maxAvail);
        const adminBaseTotal = (Number(closeReadyModal.adminSalePriceVnd) || 0) * qty;
        const comm = Math.max(0, Number(closeReadyForm.commissionVnd) || 0);
        const totalCustomerPrice = adminBaseTotal + comm;

        let paidNow = 0;
        if (closeReadyForm.paymentType === 'full') {
          paidNow = totalCustomerPrice;
        } else if (closeReadyForm.paymentType === 'deposit') {
          paidNow = Math.min(
            totalCustomerPrice,
            Math.max(0, Number(closeReadyForm.depositAmount) || 0)
          );
        }
        const codRemaining = Math.max(0, totalCustomerPrice - paidNow);

        return (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl my-8">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-bold text-base text-gray-900">
                    Chốt Đơn Hàng Sẵn — #{nextOrderCode}
                  </h3>
                  <p className="text-[11px] text-gray-500 truncate max-w-[280px]">
                    {closeReadyModal.name}{' '}
                    {closeReadyModal.description ? `(${closeReadyModal.description})` : ''}
                  </p>
                </div>
                <button
                  onClick={() => setCloseReadyModal(null)}
                  className="p-1 text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmCloseReadyOrder} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Tên khách hàng *</label>
                    <input
                      type="text"
                      required
                      value={closeReadyForm.customerName}
                      onChange={(e) =>
                        setCloseReadyForm({ ...closeReadyForm, customerName: e.target.value })
                      }
                      placeholder="VD: Minh Anh"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">SĐT nhận hàng *</label>
                    <input
                      type="tel"
                      required
                      value={closeReadyForm.customerPhone}
                      onChange={(e) =>
                        setCloseReadyForm({ ...closeReadyForm, customerPhone: e.target.value })
                      }
                      placeholder="09xx..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Địa chỉ giao hàng *</label>
                  <input
                    type="text"
                    required
                    value={closeReadyForm.customerAddress}
                    onChange={(e) =>
                      setCloseReadyForm({ ...closeReadyForm, customerAddress: e.target.value })
                    }
                    placeholder="Số nhà, tên đường, phường/xã..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 bg-orange-50/70 p-3 rounded-2xl border border-orange-200">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Số lượng (Còn {maxAvail}):
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={maxAvail}
                      required
                      value={closeReadyForm.quantity}
                      onChange={(e) =>
                        setCloseReadyForm({ ...closeReadyForm, quantity: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-purple-700 mb-1">
                      Hoa hồng CTV tự nhập (₫) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={closeReadyForm.commissionVnd}
                      onChange={(e) =>
                        setCloseReadyForm({ ...closeReadyForm, commissionVnd: e.target.value })
                      }
                      placeholder="VD: 30000"
                      className="w-full px-3 py-2 rounded-xl border border-purple-300 bg-white font-bold text-purple-800"
                    />
                  </div>

                  <div className="col-span-2 pt-2 border-t border-orange-200/80 flex items-center justify-between">
                    <span className="text-gray-600">
                      Giá gốc Admin: <strong>{formatVND(adminBaseTotal)}</strong>
                    </span>
                    <span className="text-sm font-black text-orange-600">
                      Giá khách mua: {formatVND(totalCustomerPrice)}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2.5">
                  <label className="block font-extrabold text-blue-900 uppercase text-[11px]">
                    Hình thức khách thanh toán:
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'cod', label: 'Khách COD' },
                      { id: 'deposit', label: 'Khách Cọc' },
                      { id: 'full', label: 'Bank Full' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setCloseReadyForm({ ...closeReadyForm, paymentType: opt.id })
                        }
                        className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                          closeReadyForm.paymentType === opt.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-blue-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {closeReadyForm.paymentType === 'deposit' && (
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Số tiền khách đã cọc (VNĐ) *:
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max={totalCustomerPrice}
                        value={closeReadyForm.depositAmount}
                        onChange={(e) =>
                          setCloseReadyForm({ ...closeReadyForm, depositAmount: e.target.value })
                        }
                        placeholder="VD: 100000"
                        className="w-full px-3 py-2 rounded-xl border border-blue-300 bg-white font-bold text-emerald-700"
                      />
                    </div>
                  )}

                  {closeReadyForm.paymentType !== 'cod' && (
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Tải ảnh bill chuyển khoản:
                      </label>
                      <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-blue-300 rounded-2xl cursor-pointer bg-white hover:bg-blue-50/50 transition overflow-hidden">
                        {isUploadingReadyBill ? (
                          <span className="text-[11px] font-bold text-blue-600">
                            Đang tải ảnh bill...
                          </span>
                        ) : closeReadyForm.billImage ? (
                          <img
                            src={closeReadyForm.billImage}
                            alt="Bill"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-blue-600 text-[11px]">
                            <Upload className="w-4 h-4 mb-1" />
                            <span className="font-semibold">Chọn ảnh bill khách chuyển khoản</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadReadyOrderBill}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 text-[11px] font-bold">
                    <span className="text-emerald-700">Đã thanh toán: {formatVND(paidNow)}</span>
                    <span className="text-orange-600">Thu COD còn lại: {formatVND(codRemaining)}</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Ghi chú giao hàng</label>
                  <input
                    type="text"
                    value={closeReadyForm.note}
                    onChange={(e) => setCloseReadyForm({ ...closeReadyForm, note: e.target.value })}
                    placeholder="Ghi chú thêm cho Admin..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCloseReadyModal(null)}
                    className="px-4 py-2 rounded-xl border text-xs font-bold"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isUploadingReadyBill}
                    className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs shadow"
                  >
                    Xác Nhận Chốt Đơn
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {editReadyItemModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">Chỉnh Sửa Hàng Sẵn</h3>
              <button
                onClick={() => setEditReadyItemModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Tên sản phẩm</label>
                <input
                  type="text"
                  value={editReadyItemModal.name}
                  onChange={(e) =>
                    setEditReadyItemModal({ ...editReadyItemModal, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Size / Màu / Tình trạng</label>
                <input
                  type="text"
                  value={editReadyItemModal.description}
                  onChange={(e) =>
                    setEditReadyItemModal({ ...editReadyItemModal, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Số lượng tồn</label>
                  <input
                    type="number"
                    min="0"
                    value={editReadyItemModal.quantity}
                    onChange={(e) =>
                      setEditReadyItemModal({ ...editReadyItemModal, quantity: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-purple-700 mb-1">Giá vốn (₫)</label>
                  <input
                    type="number"
                    value={editReadyItemModal.costPriceVnd}
                    onChange={(e) =>
                      setEditReadyItemModal({ ...editReadyItemModal, costPriceVnd: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-purple-300 font-bold text-purple-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-orange-700 mb-1">Giá bán (₫)</label>
                  <input
                    type="number"
                    value={editReadyItemModal.adminSalePriceVnd}
                    onChange={(e) =>
                      setEditReadyItemModal({
                        ...editReadyItemModal,
                        adminSalePriceVnd: e.target.value
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-orange-300 font-bold text-orange-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditReadyItemModal(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEditReadyItem}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
              >
                Lưu Thay Đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteReadyItemTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">
              Xóa "{deleteReadyItemTarget.name}" khỏi Kho Hàng Sẵn?
            </h3>
            <p className="text-xs text-gray-500">
              Các đơn hàng đã chốt trước đó từ món này vẫn được giữ nguyên lịch sử.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteReadyItemTarget(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={confirmDeleteReadyItem}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {shippingModalOrder && (() => {
        const currentRemaining = Number(shippingModalOrder.codVnd) || 0;
        const extraAmt = Math.max(0, Number(shipModalExtraPaid) || 0);
        const newRemaining = Math.max(0, currentRemaining - extraAmt);

        return (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl my-8">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold text-base text-gray-900">
                  Báo Giao Hàng — #{shippingModalOrder.code}
                </h3>
                <button
                  onClick={() => setShippingModalOrder(null)}
                  className="p-1 text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Số điện thoại nhận hàng:
                  </label>
                  <input
                    type="tel"
                    value={shipModalPhone}
                    onChange={(e) => setShipModalPhone(e.target.value)}
                    placeholder="Nhập SĐT khách hàng..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Địa chỉ nhận hàng chi tiết:
                  </label>
                  <textarea
                    value={shipModalAddress}
                    onChange={(e) => setShipModalAddress(e.target.value)}
                    placeholder="Nhập địa chỉ nhận hàng..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-blue-900 uppercase text-[11px]">
                      Khách chuyển khoản thêm (Nếu có)
                    </span>
                    <span className="text-[11px] font-bold text-gray-600">
                      Còn thiếu: <strong className="text-orange-600">{formatVND(currentRemaining)}</strong>
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Khách trả thêm (VNĐ):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={shipModalExtraPaid}
                        onChange={(e) => setShipModalExtraPaid(e.target.value)}
                        placeholder="VD: 150000"
                        className="w-full px-3 py-2 rounded-xl border border-blue-300 bg-white font-bold text-blue-900"
                      />
                      {currentRemaining > 0 && (
                        <button
                          type="button"
                          onClick={() => setShipModalExtraPaid(String(currentRemaining))}
                          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] whitespace-nowrap shrink-0"
                        >
                          Bank đủ {formatVND(currentRemaining)}
                        </button>
                      )}
                    </div>
                    {extraAmt > 0 && (
                      <div className="mt-1.5 text-[11px] font-bold text-emerald-700">
                        Còn lại thu COD sau khi trừ: {formatVND(newRemaining)}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Upload ảnh bill khách trả thêm:
                    </label>
                    <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-blue-300 rounded-2xl cursor-pointer bg-white hover:bg-blue-50/50 transition overflow-hidden">
                      {isUploadingExtraBill ? (
                        <span className="text-[11px] font-bold text-blue-600">Đang tải ảnh bill...</span>
                      ) : shipModalExtraBill ? (
                        <img
                          src={shipModalExtraBill}
                          alt="Bill trả thêm"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-blue-500 text-[11px]">
                          <Upload className="w-4 h-4 mb-1" />
                          <span className="font-semibold">Chọn ảnh bill khách bank thêm</span>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadExtraPaymentBill}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShippingModalOrder(null)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold"
                >
                  Hủy
                </button>
                <button
                  disabled={isUploadingExtraBill}
                  onClick={handleConfirmShippingReport}
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs shadow"
                >
                  Xác Nhận Báo Giao
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {editOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">
                Chỉnh Sửa Đơn Hàng #{editOrderModal.code}
              </h3>
              <button
                onClick={() => setEditOrderModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Tên khách hàng</label>
                <input
                  type="text"
                  value={editOrderModal.customerName}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, customerName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={editOrderModal.customerPhone}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, customerPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Địa chỉ nhận hàng</label>
                <input
                  type="text"
                  value={editOrderModal.customerAddress}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, customerAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">
                  Sản phẩm (Gồm phân loại, nhiều món)
                </label>
                <textarea
                  rows={2}
                  value={editOrderModal.productName}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, productName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Link sản phẩm</label>
                <textarea
                  rows={2}
                  value={editOrderModal.sizeColor}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, sizeColor: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">MVĐ Taobao</label>
                <input
                  type="text"
                  value={editOrderModal.cnTracking}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, cnTracking: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Giá tệ gốc (¥)</label>
                <input
                  type="number"
                  step="0.1"
                  value={editOrderModal.costCny}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, costCny: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  value={editOrderModal.salePriceVnd}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, salePriceVnd: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Khách đã cọc / thanh toán (VNĐ)</label>
                <input
                  type="number"
                  value={editOrderModal.depositVnd}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, depositVnd: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                <input
                  id="edit_postpaid_weight"
                  type="checkbox"
                  checked={Boolean(editOrderModal.postpaidWeight)}
                  onChange={(e) =>
                    setEditOrderModal({ ...editOrderModal, postpaidWeight: e.target.checked })
                  }
                  className="rounded text-amber-600"
                />
                <label htmlFor="edit_postpaid_weight" className="font-bold text-amber-900 cursor-pointer">
                  Đơn phí cân trả sau
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditOrderModal(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  updateOrderField(editOrderModal.id, editOrderModal);
                  setEditOrderModal(null);
                  showToast('Đã lưu chỉnh sửa đơn hàng!');
                }}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
              >
                Lưu Thay Đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {checkoutModalBatch && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">
                Check-out Kiểm Đếm — {checkoutModalBatch.name}
              </h3>
              <button
                onClick={() => setCheckoutModalBatch(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Tích chọn các MVĐ Taobao thực tế đã nhận đủ trong bao hàng. Khi xác nhận, toàn bộ đơn nội địa thuộc các MVĐ này sẽ tự động cập nhật sang <strong>Có sẵn</strong> cho CTV:
            </p>

            <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-2xl divide-y divide-gray-100">
              {checkoutModalBatch.cnTrackings?.map((trk) => {
                const isOk = verifiedTrackings.includes(trk);
                return (
                  <label
                    key={trk}
                    className="flex items-center justify-between p-3 text-xs cursor-pointer hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isOk}
                        onChange={() => {
                          setVerifiedTrackings((prev) =>
                            prev.includes(trk)
                              ? prev.filter((x) => x !== trk)
                              : [...prev, trk]
                          );
                        }}
                        className="rounded text-emerald-600"
                      />
                      <span className="font-mono font-bold text-gray-900 notranslate" translate="no">
                        {trk}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {isOk ? 'Đủ hàng' : 'Thiếu'}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCheckoutModalBatch(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Đóng
              </button>
              <button
                onClick={handleConfirmBatchCheckout}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow"
              >
                Xác Nhận Đủ Hàng & Cập Nhật Có Sẵn
              </button>
            </div>
          </div>
        </div>
      )}

      {viewBatchModal && (() => {
        const batchOrders = appData.orders.filter(
          (o) =>
            o.batchId === viewBatchModal.id ||
            (viewBatchModal.orderIds || []).includes(o.id)
        );
        const perOrderFee =
          batchOrders.length > 0
            ? Math.round((Number(viewBatchModal.totalFeeVnd) || 0) / batchOrders.length)
            : 0;

        return (
          <div
            onClick={() => setViewBatchModal(null)}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl my-8"
            >
              <div className="flex items-start justify-between border-b border-gray-100 pb-3 gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base sm:text-lg text-gray-900">
                      {viewBatchModal.name}
                    </h3>
                    {viewBatchModal.postpaidWeight && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        Phí cân trả sau
                      </span>
                    )}
                    {viewBatchModal.checkedOut ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Đã check-out xác nhận
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        Chưa check-out
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Ngày tạo đợt kho: {viewBatchModal.createdAt}
                  </p>
                </div>

                <button
                  onClick={() => setViewBatchModal(null)}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200">
                  <div className="text-[11px] text-gray-500">Tổng cân nặng</div>
                  <div className="font-extrabold text-gray-900 text-sm mt-0.5">
                    {viewBatchModal.totalKg} kg
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200">
                  <div className="text-[11px] text-orange-700">Tổng cước đợt kho</div>
                  <div className="font-extrabold text-orange-700 text-sm mt-0.5">
                    {viewBatchModal.postpaidWeight && Number(viewBatchModal.totalFeeVnd) === 0
                      ? 'Trả sau (0 ₫)'
                      : formatVND(viewBatchModal.totalFeeVnd)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200">
                  <div className="text-[11px] text-purple-700">Cước chia / đơn</div>
                  <div className="font-extrabold text-purple-800 text-sm mt-0.5">
                    {formatVND(perOrderFee)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200">
                  <div className="text-[11px] text-blue-700">Số kiện / Đơn</div>
                  <div className="font-extrabold text-blue-900 text-sm mt-0.5">
                    {viewBatchModal.cnTrackings?.length || 0} MVĐ / {batchOrders.length} đơn
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-gray-600 uppercase">
                  Danh sách MVĐ Taobao trong bao ({viewBatchModal.cnTrackings?.length || 0}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(viewBatchModal.cnTrackings || []).map((trk) => (
                    <span
                      key={trk}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-mono font-bold text-xs notranslate"
                      translate="no"
                    >
                      {trk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold text-gray-600 uppercase">
                  Chi tiết các đơn nội địa trong đợt kho ({batchOrders.length} đơn):
                </div>
                <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-2xl divide-y divide-gray-100">
                  {batchOrders.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-400">
                      Không tìm thấy đơn nội địa liên kết với đợt kho này.
                    </div>
                  ) : (
                    batchOrders.map((ord) => {
                      const stObj =
                        ORDER_STATUSES.find((s) => s.id === ord.status) || ORDER_STATUSES[0];
                      return (
                        <div
                          key={ord.id}
                          className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-gray-50"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="px-2 py-0.5 rounded bg-gray-900 text-white font-mono font-bold text-[11px] notranslate"
                                translate="no"
                              >
                                #{ord.code}
                              </span>
                              <span className="font-bold text-gray-900 notranslate" translate="no">
                                {ord.customerName}
                              </span>
                              <span className="text-gray-400">({ord.ctvName})</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${stObj.color}`}
                              >
                                {stObj.label}
                              </span>
                            </div>
                            <div className="text-gray-700 truncate notranslate" translate="no">
                              {ord.productName}{' '}
                              <span className="text-orange-600 font-bold">
                                {formatOrderQuantityBadge(ord.productName, ord.quantity)}
                              </span>
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <div className="font-mono text-[11px] text-blue-700 font-bold notranslate" translate="no">
                              {ord.cnTracking}
                            </div>
                            <div className="text-[11px] text-purple-700 font-bold">
                              Cước kho: {formatVND(ord.vnShippingCostVnd || perOrderFee)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const targetBatch = viewBatchModal;
                      setViewBatchModal(null);
                      openCheckoutModal(targetBatch);
                    }}
                    className="px-4 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>
                      {viewBatchModal.checkedOut ? 'Kiểm đếm lại đợt kho' : 'Check-out kiểm hàng'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteBatchTarget(viewBatchModal)}
                    className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa đợt kho</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewBatchModal(null)}
                  className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {deleteBatchTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">
              Xác nhận xóa "{deleteBatchTarget.name}"?
            </h3>
            <p className="text-xs text-gray-500">
              Đợt xuất kho này sẽ bị xóa và cước chia của các đơn liên quan sẽ được đặt lại về 0 ₫.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteBatchTarget(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={confirmDeleteBatch}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {payoutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900">
                Thanh Toán Hoa Hồng — {payoutModal.ctvObj.name}
              </h3>
              <button
                onClick={() => setPayoutModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Số tiền hoa hồng đã thanh toán (VNĐ):
                </label>
                <input
                  type="number"
                  value={paidInputAmount}
                  onChange={(e) => setPaidInputAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold text-emerald-700"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Upload ảnh bill chuyển khoản:
                </label>
                <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer bg-gray-50 overflow-hidden">
                  {payoutBillBase64 ? (
                    <img
                      src={payoutBillBase64}
                      alt="Bill"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-gray-400 text-xs">
                      <Upload className="w-5 h-5 mb-1" />
                      <span>Chọn ảnh bill chuyển khoản</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPayoutBill}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setPayoutModal(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={confirmCommissionPayout}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
              >
                Xác Nhận Đã Thanh Toán
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Xác nhận xóa đơn hàng?</h3>
            <p className="text-xs text-gray-500">
              Dữ liệu đơn hàng này sẽ bị xóa khỏi hệ thống và không thể khôi phục.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={confirmDeleteOrder}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
              >
                Xóa Đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteCtvTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">
              Xóa tài khoản CTV "{deleteCtvTarget.name}"?
            </h3>
            <p className="text-xs text-gray-500">
              Tài khoản <strong className="text-gray-700">@{deleteCtvTarget.username}</strong> sẽ bị
              xóa khỏi danh sách CTV và không thể đăng nhập lại. Các đơn hàng cũ vẫn được giữ nguyên
              lịch sử.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteCtvTarget(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={confirmDeleteCtv}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
              >
                Xác Nhận Xóa CTV
              </button>
            </div>
          </div>
        </div>
      )}

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-white rounded-3xl p-2 shadow-2xl"
          >
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-gray-900 shadow-lg flex items-center justify-center font-bold"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
