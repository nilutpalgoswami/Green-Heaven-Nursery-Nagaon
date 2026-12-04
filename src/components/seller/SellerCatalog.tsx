import React, { useRef, useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { CareLevel, Product, ProductCategory } from '../../types/nursery';
import {
  AlertCircle,
  Camera,
  Check,
  Edit3,
  ImagePlus,
  Link2,
  Plus,
  Search,
  Sprout,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const CATEGORIES: ProductCategory[] = [
  'Indoor Plants',
  'Outdoor Plants',
  'Fruit Plants',
  'Palm Trees',
  'Decorative Plants',
  'Soil & Fertilizers',
  'Gardening Services',
];

const PRESET_IMAGES = [
  { label: 'Assam Lemon / Kaji Nemu', path: '/images/kaji_nemu.jpg' },
  { label: 'Holy Tulsi Shrub', path: '/images/tulsi.jpg' },
  { label: 'Hibiscus Hybrid Bloom', path: '/images/hibiscus.jpg' },
  { label: 'Monstera Deliciosa', path: '/images/monstera.jpg' },
  { label: 'Areca Palm Lush', path: '/images/areca_palm.jpg' },
  { label: 'Snake Plant Air Purifier', path: '/images/snake_plant.jpg' },
  { label: 'Flower Plant Assortment', path: '/images/flower_plants.jpg' },
  { label: 'Fruit Trees & Orchard', path: '/images/fruit_plants.jpg' },
  { label: 'Ornamental Foliage', path: '/images/ornamental_plants.jpg' },
  { label: 'Vegetable Saplings', path: '/images/vegetable_plants.jpg' },
  { label: 'Organic Vermicompost', path: '/images/vermicompost.jpg' },
];

const MAX_GALLERY_IMAGES = 5;

/**
 * Compresses and resizes an uploaded image File into a crisp JPEG/WebP Data URL
 * so even 4K phone camera photos save smoothly in localStorage.
 */
async function compressImageFile(file: File, maxDim = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const SellerCatalog: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    updateProductStock,
    updateProductPrice,
    deleteProduct,
    pushToast,
  } = useNursery();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<ProductCategory | 'All'>('All');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Quick row photo replacement ref
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const [quickUploadTargetId, setQuickUploadTargetId] = useState<string | null>(null);

  // Modal file input ref
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form State for Add / Edit Catalog Item
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Indoor Plants');
  const [price, setPrice] = useState('250');
  const [originalPrice, setOriginalPrice] = useState('320');
  const [stock, setStock] = useState('20');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [description, setDescription] = useState('');
  const [careLevel, setCareLevel] = useState<CareLevel>('Easy');
  const [sunlight, setSunlight] = useState('Bright Indirect Sunlight');
  const [wateringGuide, setWateringGuide] = useState('Water when topsoil feels dry');
  const [potSize, setPotSize] = useState('Standard Nursery Grower Pot / Polybag');
  const [badge, setBadge] = useState('New Arrival');
  const [formError, setFormError] = useState('');

  // Open modal for Adding a brand new product
  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setCategory('Indoor Plants');
    setPrice('250');
    setOriginalPrice('320');
    setStock('20');
    setGalleryImages([]);
    setCustomImageUrl('');
    setShowPresets(false);
    setDescription('');
    setCareLevel('Easy');
    setSunlight('Bright Indirect Sunlight');
    setWateringGuide('Water when topsoil feels dry');
    setPotSize('Standard Nursery Grower Pot / Polybag');
    setBadge('New Arrival');
    setFormError('');
    setShowModal(true);
  };

  // Open modal for Editing an existing product & its images
  const openEditModal = (plant: Product) => {
    setEditingId(plant.id);
    setName(plant.name);
    setCategory(plant.category);
    setPrice(String(plant.price));
    setOriginalPrice(plant.originalPrice ? String(plant.originalPrice) : '');
    setStock(String(plant.stock));
    const existingImgs =
      plant.images && plant.images.length > 0
        ? plant.images
        : plant.image
        ? [plant.image]
        : [];
    setGalleryImages(existingImgs);
    setCustomImageUrl('');
    setShowPresets(false);
    setDescription(plant.description);
    setCareLevel(plant.careLevel);
    setSunlight(plant.sunlight || 'Bright Indirect Sunlight');
    setWateringGuide(plant.wateringGuide || 'Water when topsoil feels dry');
    setPotSize(plant.potSize || 'Standard Nursery Grower Pot');
    setBadge(plant.badge || '');
    setFormError('');
    setShowModal(true);
  };

  // Handle uploading 1 or multiple files inside the Add/Edit modal
  const handleFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError('');
    setUploadingPhoto(true);
    try {
      const remainingSlots = MAX_GALLERY_IMAGES - galleryImages.length;
      if (remainingSlots <= 0) {
        setFormError(`Maximum ${MAX_GALLERY_IMAGES} photos allowed per plant.`);
        setUploadingPhoto(false);
        return;
      }
      const selectedFiles = Array.from(files).slice(0, remainingSlots);
      const compressedList: string[] = [];
      for (const file of selectedFiles) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        compressedList.push(dataUrl);
      }
      if (compressedList.length > 0) {
        setGalleryImages((prev) => [...prev, ...compressedList].slice(0, MAX_GALLERY_IMAGES));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setUploadingPhoto(false);
      if (modalFileInputRef.current) {
        modalFileInputRef.current.value = '';
      }
    }
  };

  // Handle 1-click quick photo replacement from a table row
  const handleQuickRowPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !quickUploadTargetId) return;
    try {
      const dataUrl = await compressImageFile(file);
      const target = products.find((p) => p.id === quickUploadTargetId);
      const restImages = (target?.images || []).filter((img) => img !== target?.image);
      updateProduct(quickUploadTargetId, {
        image: dataUrl,
        images: [dataUrl, ...restImages].slice(0, MAX_GALLERY_IMAGES),
      });
      pushToast({ message: `Updated photo for ${target?.name || 'plant'}` });
    } catch {
      pushToast({ message: 'Could not upload photo. Please try another image.' });
    } finally {
      setQuickUploadTargetId(null);
      if (quickFileInputRef.current) {
        quickFileInputRef.current.value = '';
      }
    }
  };

  const handleAddImageUrl = () => {
    const clean = customImageUrl.trim();
    if (!clean) return;
    if (galleryImages.length >= MAX_GALLERY_IMAGES) {
      setFormError(`Maximum ${MAX_GALLERY_IMAGES} photos allowed per plant.`);
      return;
    }
    setGalleryImages((prev) => [...prev, clean]);
    setCustomImageUrl('');
    setFormError('');
  };

  const handleSelectPreset = (path: string) => {
    if (galleryImages.includes(path)) {
      // Make it primary cover photo
      setGalleryImages((prev) => [path, ...prev.filter((x) => x !== path)]);
      return;
    }
    if (galleryImages.length >= MAX_GALLERY_IMAGES) {
      // Replace the primary cover photo if full
      setGalleryImages((prev) => [path, ...prev.slice(1)]);
      return;
    }
    setGalleryImages((prev) => [path, ...prev]);
    setFormError('');
  };

  const handleSetPrimaryPhoto = (idx: number) => {
    setGalleryImages((prev) => {
      const chosen = prev[idx];
      if (!chosen) return prev;
      return [chosen, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemovePhoto = (idx: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCatalogItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter the plant or product title.');
      return;
    }
    if (galleryImages.length === 0) {
      setFormError('Please upload at least 1 product photo (or select a preset image).');
      return;
    }
    const numPrice = Number(price);
    const numStock = Number(stock);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFormError('Please enter a valid selling price.');
      return;
    }

    const primaryImage = galleryImages[0];
    const payload = {
      name: name.trim(),
      category,
      price: numPrice,
      originalPrice: originalPrice && Number(originalPrice) > numPrice ? Number(originalPrice) : undefined,
      stock: isNaN(numStock) ? 10 : Math.max(0, numStock),
      image: primaryImage,
      images: galleryImages,
      description:
        description.trim() ||
        `${name.trim()} raised and acclimatized at Green Heaven Nursery, Kawaimari, Nagaon.`,
      careLevel,
      sunlight: sunlight.trim() || 'Bright Indirect Sunlight',
      wateringGuide: wateringGuide.trim() || undefined,
      potSize: potSize.trim() || undefined,
      badge: badge.trim() || undefined,
      isSeasonal: true,
    };

    if (editingId) {
      updateProduct(editingId, payload);
      pushToast({ message: `Updated "${payload.name}" in catalog` });
    } else {
      addProduct(payload);
      pushToast({ message: `Published "${payload.name}" to storefront` });
    }

    setShowModal(false);
    setEditingId(null);
    setFormError('');
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = filterCat === 'All' || p.category === filterCat;
    const matchesSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Hidden 1-click file input for table row quick photo swap */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickRowPhotoChange}
      />

      {/* Top Action Bar (Meesho / Flipkart Supplier Panel Style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base text-stone-900">
              Catalog &amp; Product Photo Upload
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              {products.length} Active Listings
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Upload your own plant photos directly from your phone camera or computer (like Meesho / Flipkart Supplier Hub), edit prices, and manage live stock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 bg-[#348E38] hover:bg-[#2A742E] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors"
          >
            <ImagePlus className="w-4 h-4" />
            <span>+ Upload New Catalog / Plant</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-stone-50 p-3 rounded-2xl border border-stone-200">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterCat('All')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCat === 'All'
                ? 'bg-[#0F4229] text-white'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            All ({products.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                filterCat === cat
                  ? 'bg-[#348E38] text-white'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search plant title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Product Photo &amp; Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Selling Price (₹)</th>
                <th className="py-3 px-4">Stock Level</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Photo / Edit / Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.map((plant) => {
                const photoCount = plant.images?.length || 1;
                return (
                  <tr key={plant.id} className="hover:bg-stone-50/70 transition-colors">
                    {/* Image with 1-Click Camera Upload Overlay & Title */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative group shrink-0">
                          <img
                            src={plant.image}
                            alt={plant.name}
                            className="w-14 h-14 rounded-xl object-cover border border-stone-200"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setQuickUploadTargetId(plant.id);
                              quickFileInputRef.current?.click();
                            }}
                            title="Click to upload a new photo from your device"
                            className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex flex-col items-center justify-center text-white text-[9px] font-bold"
                          >
                            <Camera className="w-4 h-4 mb-0.5" />
                            <span>Change</span>
                          </button>
                          {photoCount > 1 && (
                            <span className="absolute -bottom-1 -right-1 bg-[#0F4229] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full border border-white">
                              {photoCount} pics
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="font-bold text-stone-900 text-xs truncate max-w-[220px]">
                            {plant.name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            {plant.badge && (
                              <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-semibold">
                                {plant.badge}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setQuickUploadTargetId(plant.id);
                                quickFileInputRef.current?.click();
                              }}
                              className="text-[11px] font-semibold text-[#348E38] hover:underline flex items-center gap-1"
                            >
                              <Camera className="w-3 h-3" />
                              <span>Upload Photo</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4 text-stone-700 font-medium">
                      {plant.category}
                    </td>

                    {/* Price (In-place adjustable) */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-sm text-[#0F291E]">₹{plant.price}</span>
                        {plant.originalPrice && plant.originalPrice > plant.price && (
                          <span className="text-[11px] text-stone-400 line-through ml-1">
                            ₹{plant.originalPrice}
                          </span>
                        )}
                        <div className="flex flex-col ml-1.5">
                          <button
                            type="button"
                            onClick={() => updateProductPrice(plant.id, plant.price + 10)}
                            className="text-[10px] text-stone-400 hover:text-stone-700 leading-none"
                            title="+₹10"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => updateProductPrice(plant.id, plant.price - 10)}
                            className="text-[10px] text-stone-400 hover:text-stone-700 leading-none"
                            title="-₹10"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Stock Controls (+ / -) */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateProductStock(plant.id, -1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center text-xs"
                        >
                          -
                        </button>
                        <span className="font-bold font-mono text-xs w-8 text-center text-stone-900">
                          {plant.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateProductStock(plant.id, 1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center text-xs"
                        >
                          +
                        </button>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4">
                      {plant.stock > 10 ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          In Stock ({plant.stock})
                        </span>
                      ) : plant.stock > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Low Stock ({plant.stock})
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                          Out of Stock
                        </span>
                      )}
                    </td>

                    {/* Edit & Delete Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(plant)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#E8F5E9] hover:bg-[#348E38] text-[#0F4229] hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                          title="Edit product details & upload photos"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit / Photos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(plant.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Delete plant from catalog"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Meesho / Flipkart Seller Style Add & Edit Catalog Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-stone-300 relative max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-stone-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#348E38] flex items-center justify-center">
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#0F4229]">
                    {editingId ? 'Edit Product & Upload Photos' : 'Add New Catalog Listing'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Upload real plant photos from your phone or computer (up to {MAX_GALLERY_IMAGES} images)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCatalogItem} className="space-y-5 text-xs">
              {/* STEP 1: MEESHO / FLIPKART STYLE PRODUCT PHOTO UPLOADER */}
              <div className="bg-[#F8FBF8] p-4 rounded-2xl border border-[#348E38]/30 space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[#0F4229] text-xs flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#348E38]" />
                    <span>
                      1. Upload Plant Photos * ({galleryImages.length}/{MAX_GALLERY_IMAGES})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPresets((v) => !v)}
                    className="text-[11px] font-semibold text-[#348E38] hover:underline"
                  >
                    {showPresets ? 'Hide Nursery Presets' : 'Or pick from Nursery Presets'}
                  </button>
                </div>

                {/* Hidden File Input (supports multi-select + mobile camera/gallery) */}
                <input
                  ref={modalFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesUpload(e.target.files)}
                />

                {/* Drag & Drop / Tap to Upload Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesUpload(e.dataTransfer.files);
                  }}
                  onClick={() => modalFileInputRef.current?.click()}
                  className={`cursor-pointer border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                    isDragging
                      ? 'border-[#348E38] bg-[#E8F5E9]'
                      : 'border-[#348E38]/50 bg-white hover:border-[#348E38] hover:bg-[#E8F5E9]/40'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-sm text-[#0F4229]">
                    {uploadingPhoto
                      ? 'Processing & Optimizing Photo...'
                      : 'Tap to Upload Plant Photo from Phone / Computer'}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Supports JPG, PNG, WEBP · Take a live photo or choose from Gallery · First photo is Front Cover
                  </p>
                </div>

                {/* Uploaded Photo Slots (Meesho 5-Slot Grid) */}
                {galleryImages.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-stone-600">
                      Uploaded Product Gallery (Tap ★ on any photo to make it the Front Cover):
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                      {galleryImages.map((imgSrc, idx) => (
                        <div
                          key={`${idx}-${imgSrc.slice(0, 24)}`}
                          className={`relative group aspect-square rounded-xl overflow-hidden border-2 bg-white ${
                            idx === 0 ? 'border-[#348E38] ring-2 ring-[#348E38]/20' : 'border-stone-200'
                          }`}
                        >
                          <img
                            src={imgSrc}
                            alt={`Product angle ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {idx === 0 ? (
                            <span className="absolute top-1 left-1 bg-[#348E38] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                              Main Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryPhoto(idx)}
                              title="Make this the Main Cover Photo"
                              className="absolute top-1 left-1 bg-black/65 hover:bg-[#348E38] text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5"
                            >
                              <Star className="w-2.5 h-2.5" />
                              <span>Set Main</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            title="Remove photo"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      {galleryImages.length < MAX_GALLERY_IMAGES && (
                        <button
                          type="button"
                          onClick={() => modalFileInputRef.current?.click()}
                          className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-[#348E38] bg-white flex flex-col items-center justify-center text-stone-500 hover:text-[#348E38] transition-colors"
                        >
                          <Plus className="w-5 h-5 mb-0.5" />
                          <span className="text-[10px] font-bold">Add Photo</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Paste Direct Image Link Option */}
                <div className="flex gap-2 pt-1">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      placeholder="Or paste a direct image URL (https://...)"
                      className="w-full pl-8 pr-3 py-2 bg-white border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-[#348E38]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    disabled={!customImageUrl.trim()}
                    className="px-3.5 py-2 bg-white border border-stone-300 hover:border-[#348E38] text-[#0F4229] rounded-xl font-bold text-xs disabled:opacity-40"
                  >
                    Add Link
                  </button>
                </div>

                {/* Optional Visual Preset Picker */}
                {showPresets && (
                  <div className="pt-2 border-t border-stone-200 space-y-2">
                    <div className="text-[11px] font-semibold text-stone-600">
                      Tap a nursery stock preset photo to add:
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-36 overflow-y-auto p-1">
                      {PRESET_IMAGES.map((preset) => {
                        const selected = galleryImages.includes(preset.path);
                        return (
                          <button
                            type="button"
                            key={preset.path}
                            onClick={() => handleSelectPreset(preset.path)}
                            className={`relative rounded-lg overflow-hidden border-2 text-left group ${
                              selected ? 'border-[#348E38]' : 'border-stone-200'
                            }`}
                          >
                            <img
                              src={preset.path}
                              alt={preset.label}
                              className="w-full h-14 object-cover"
                            />
                            <div className="p-1 bg-white text-[9px] font-semibold text-stone-700 truncate">
                              {preset.label}
                            </div>
                            {selected && (
                              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#348E38] text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 2: PRODUCT DETAILS & PRICING */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">
                    Plant / Item Title *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Grafted Sweet Mango (Amrapali) - 3ft Healthy Sapling"
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38] bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Highlight Badge (optional)
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. New Arrival, Bestseller, Grafted"
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    MRP / Original (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Care Level
                  </label>
                  <select
                    value={careLevel}
                    onChange={(e) => setCareLevel(e.target.value as CareLevel)}
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38] bg-white"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low Maintenance">Low Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Sunlight Requirement
                  </label>
                  <input
                    type="text"
                    value={sunlight}
                    onChange={(e) => setSunlight(e.target.value)}
                    placeholder="e.g. Full Sun / Partial Shade"
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Pot / Sapling Size
                  </label>
                  <input
                    type="text"
                    value={potSize}
                    onChange={(e) => setPotSize(e.target.value)}
                    placeholder="e.g. 6-inch pot (2 ft height)"
                    className="w-full px-3 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Product Description &amp; Care Notes
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe sapling height, blooming/fruiting season, and potting care..."
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:border-[#348E38]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 border border-stone-300 rounded-xl font-bold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#348E38] hover:bg-[#2A742E] text-white rounded-xl font-bold shadow-sm transition-colors"
                >
                  {editingId ? 'Save Changes to Catalog' : 'Publish to Storefront'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
