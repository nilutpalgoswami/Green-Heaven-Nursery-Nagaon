import React, { useRef, useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { CareLevel, Product, ProductCategory } from '../../types/nursery';
import { uploadProductImage } from '../../lib/firebase';
import { PlantImage } from '../PlantImage';
import {
  AlertCircle,
  Camera,
  Check,
  CloudCheck,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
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

type StatusFilter = 'all' | 'published' | 'draft' | 'featured' | 'out-of-stock';

export const SellerCatalog: React.FC = () => {
  const {
    allSellerProducts,
    isCloudSynced,
    addProduct,
    updateProduct,
    updateProductStock,
    updateProductPrice,
    toggleProductStatus,
    toggleProductAvailability,
    toggleProductFeatured,
    deleteProduct,
    seedInitialCatalogToCloud,
    firebaseUser,
    pushToast,
  } = useNursery();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<ProductCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);

  // Delete confirmation modal state
  const [confirmDeletePlant, setConfirmDeletePlant] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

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
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [publishStatus, setPublishStatus] = useState<'published' | 'draft'>('published');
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
    setIsAvailable(true);
    setIsFeatured(false);
    setPublishStatus('published');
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
    setIsAvailable(plant.isAvailable ?? plant.stock > 0);
    setIsFeatured(Boolean(plant.isFeatured ?? plant.isBestseller));
    setPublishStatus(plant.status === 'draft' ? 'draft' : 'published');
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
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        if (!file.type.startsWith('image/')) continue;
        const url = await uploadProductImage(file, name || 'plant');
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, MAX_GALLERY_IMAGES));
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
      const target = allSellerProducts.find((p) => p.id === quickUploadTargetId);
      const uploadedUrl = await uploadProductImage(file, target?.name || 'plant');
      const restImages = (target?.images || []).filter((img) => img !== target?.image);
      const ok = await updateProduct(quickUploadTargetId, {
        image: uploadedUrl,
        images: [uploadedUrl, ...restImages].slice(0, MAX_GALLERY_IMAGES),
      });
      if (ok) {
        pushToast({ message: `Updated cloud photo for ${target?.name || 'plant'}` });
      }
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
      setGalleryImages((prev) => [path, ...prev.filter((x) => x !== path)]);
      return;
    }
    if (galleryImages.length >= MAX_GALLERY_IMAGES) {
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

  const handleSaveCatalogItem = async (e: React.FormEvent) => {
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

    setSavingForm(true);
    setFormError('');
    try {
      const primaryImage = galleryImages[0];
      const effectiveStock = isAvailable ? (isNaN(numStock) ? 10 : Math.max(0, numStock)) : 0;
      const payload = {
        name: name.trim(),
        category,
        price: numPrice,
        originalPrice:
          originalPrice && Number(originalPrice) >= numPrice ? Number(originalPrice) : undefined,
        stock: effectiveStock,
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
        isBestseller: isFeatured,
        isAvailable: isAvailable && effectiveStock > 0,
        isFeatured,
        status: publishStatus,
      };

      if (editingId) {
        const ok = await updateProduct(editingId, payload);
        if (!ok) {
          setFormError('Could not save changes to cloud database. Please try again.');
          return;
        }
        pushToast({ message: `Updated "${payload.name}" in cloud catalog` });
      } else {
        const ok = await addProduct(payload);
        if (!ok) {
          setFormError('Could not save product to cloud database. Please try again.');
          return;
        }
        pushToast({
          message:
            publishStatus === 'published'
              ? `Published "${payload.name}" to public storefront`
              : `Saved "${payload.name}" as Draft`,
        });
      }

      setShowModal(false);
      setEditingId(null);
      setFormError('');
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeletePlant) return;
    setDeleting(true);
    try {
      const ok = await deleteProduct(confirmDeletePlant.id);
      if (ok) {
        pushToast({ message: `Deleted "${confirmDeletePlant.name}" from cloud catalogue` });
      }
      setConfirmDeletePlant(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSyncCloud = async () => {
    setSyncingCloud(true);
    try {
      await seedInitialCatalogToCloud();
    } finally {
      setSyncingCloud(false);
    }
  };

  const publishedCount = allSellerProducts.filter((p) => p.status !== 'draft').length;
  const draftCount = allSellerProducts.filter((p) => p.status === 'draft').length;
  const featuredCount = allSellerProducts.filter((p) => p.isFeatured || p.isBestseller).length;
  const outOfStockCount = allSellerProducts.filter(
    (p) => p.stock === 0 || p.isAvailable === false
  ).length;

  const filteredProducts = allSellerProducts.filter((p) => {
    const matchesCat = filterCat === 'All' || p.category === filterCat;
    const matchesSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'published'
        ? p.status !== 'draft'
        : statusFilter === 'draft'
        ? p.status === 'draft'
        : statusFilter === 'featured'
        ? Boolean(p.isFeatured || p.isBestseller)
        : p.stock === 0 || p.isAvailable === false;

    return matchesCat && matchesSearch && matchesStatus;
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

      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-base text-stone-900">
              Cloud Catalogue &amp; Product Photo Manager
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
              <CloudCheck className="w-3 h-3" />
              <span>
                {isCloudSynced ? 'Live Cloud Synced' : 'Connecting...'} · {publishedCount} Published
              </span>
            </span>
            {draftCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                {draftCount} Drafts
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Every published plant added or edited here is saved in the shared cloud database and appears immediately across all customer devices and browsers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {firebaseUser?.email?.toLowerCase() === 'abhiraj48411@gmail.com' && <button
            type="button"
            onClick={handleSyncCloud}
            disabled={syncingCloud}
            className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Seed missing default nursery products into Firestore without overwriting existing products"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
            <span>Seed Default Nursery Products to Firestore</span>
          </button>}
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 bg-[#348E38] hover:bg-[#2A742E] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
          >
            <ImagePlus className="w-4 h-4" />
            <span>+ Add New Plant / Product</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills + Search */}
      <div className="bg-white p-3.5 rounded-2xl border border-stone-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {[
              { id: 'all', label: `All (${allSellerProducts.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
              { id: 'featured', label: `Featured (${featuredCount})` },
              { id: 'out-of-stock', label: `Out of Stock (${outOfStockCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as StatusFilter)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-[#0F4229] text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search plant title or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-emerald-700"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={() => setFilterCat('All')}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 ${
              filterCat === 'All'
                ? 'bg-[#348E38] text-white'
                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 ${
                filterCat === cat
                  ? 'bg-[#348E38] text-white'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards View (< md) to prevent horizontal table overflow on phones */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredProducts.map((plant) => {
          const isPublished = plant.status !== 'draft';
          const isAvail = (plant.isAvailable ?? true) && plant.stock > 0;
          return (
            <div
              key={plant.id}
              className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <PlantImage
                    plant={plant}
                    compact
                    hoverZoom={false}
                    enableAdminSwap={false}
                    wrapperClassName="relative w-16 h-16 rounded-xl overflow-hidden border border-stone-200"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setQuickUploadTargetId(plant.id);
                      quickFileInputRef.current?.click();
                    }}
                    className="mt-1 w-full text-[10px] font-bold text-[#348E38] flex items-center justify-center gap-0.5"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Photo</span>
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-stone-900 text-sm leading-snug line-clamp-2">
                      {plant.name}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isPublished
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 mt-0.5">{plant.category}</div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="font-bold text-base text-[#0F291E] tabular-nums">
                      ₹{plant.price}
                      {plant.originalPrice && plant.originalPrice > plant.price && (
                        <span className="text-xs text-stone-400 line-through ml-1.5 font-normal">
                          ₹{plant.originalPrice}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void updateProductStock(plant.id, -1)}
                        className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-xs"
                      >
                        -
                      </button>
                      <span className="font-mono font-bold text-xs w-7 text-center tabular-nums">
                        {plant.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => void updateProductStock(plant.id, 1)}
                        className="w-7 h-7 rounded-lg bg-stone-100 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleProductStatus(plant.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                      isPublished
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isPublished ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleProductAvailability(plant.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                      isAvail
                        ? 'bg-white text-stone-700 border-stone-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {isAvail ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(plant)}
                    className="px-3 py-1.5 rounded-lg bg-[#E8F5E9] text-[#0F4229] font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePlant(plant)}
                    className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                    aria-label={`Delete ${plant.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Inventory Table (md and up) */}
      <div className="hidden md:block bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Product Photo &amp; Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price (₹)</th>
                <th className="py-3 px-4">Stock &amp; Availability</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.map((plant) => {
                const photoCount = plant.images?.length || 1;
                const isPublished = plant.status !== 'draft';
                const isFeaturedPlant = Boolean(plant.isFeatured || plant.isBestseller);
                return (
                  <tr key={plant.id} className="hover:bg-stone-50/70 transition-colors">
                    {/* Image with 1-Click Camera Upload Overlay & Title */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative group shrink-0">
                          <PlantImage
                            plant={plant}
                            compact
                            hoverZoom={false}
                            enableAdminSwap={false}
                            wrapperClassName="relative w-14 h-14 rounded-xl overflow-hidden border border-stone-200"
                            className="w-full h-full object-cover"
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
                          <div className="font-bold text-stone-900 text-xs truncate max-w-[230px]">
                            {plant.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {plant.badge && (
                              <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-semibold">
                                {plant.badge}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void toggleProductFeatured(plant.id)}
                              className={`text-[10px] px-2 py-0.5 rounded font-semibold inline-flex items-center gap-0.5 border ${
                                isFeaturedPlant
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-white text-stone-500 border-stone-200 hover:text-stone-800'
                              }`}
                              title="Toggle Featured on Homepage"
                            >
                              <Star
                                className={`w-2.5 h-2.5 ${
                                  isFeaturedPlant ? 'fill-amber-500 text-amber-500' : ''
                                }`}
                              />
                              <span>{isFeaturedPlant ? 'Featured' : 'Feature'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setQuickUploadTargetId(plant.id);
                                quickFileInputRef.current?.click();
                              }}
                              className="text-[11px] font-semibold text-[#348E38] hover:underline flex items-center gap-1"
                            >
                              <Camera className="w-3 h-3" />
                              <span>Photo</span>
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
                      <div className="flex items-center gap-1 tabular-nums">
                        <span className="font-bold text-sm text-[#0F291E]">₹{plant.price}</span>
                        {plant.originalPrice && plant.originalPrice > plant.price && (
                          <span className="text-[11px] text-stone-400 line-through ml-1">
                            ₹{plant.originalPrice}
                          </span>
                        )}
                        <div className="flex flex-col ml-1.5">
                          <button
                            type="button"
                            onClick={() => void updateProductPrice(plant.id, plant.price + 10)}
                            className="text-[10px] text-stone-400 hover:text-stone-700 leading-none"
                            title="+₹10"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateProductPrice(plant.id, plant.price - 10)}
                            className="text-[10px] text-stone-400 hover:text-stone-700 leading-none"
                            title="-₹10"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Stock Controls (+ / -) & Availability Toggle */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void updateProductStock(plant.id, -1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center text-xs"
                        >
                          -
                        </button>
                        <span className="font-bold font-mono text-xs w-8 text-center text-stone-900 tabular-nums">
                          {plant.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateProductStock(plant.id, 1)}
                          className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center text-xs"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleProductAvailability(plant.id)}
                        className={`mt-1 text-[10px] font-bold hover:underline ${
                          plant.stock > 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {plant.stock > 0 ? 'In Stock (Mark Sold Out)' : 'Out of Stock (Restock)'}
                      </button>
                    </td>

                    {/* Publish / Draft Visibility Status */}
                    <td className="py-3 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isPublished
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isPublished ? 'Published (Public)' : 'Draft (Hidden)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void toggleProductStatus(plant.id)}
                          className="text-[11px] font-semibold text-stone-600 hover:text-[#0F4229] inline-flex items-center gap-1 hover:underline"
                        >
                          {isPublished ? (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Unpublish</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>Publish Now</span>
                            </>
                          )}
                        </button>
                      </div>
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
                          onClick={() => setConfirmDeletePlant(plant)}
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

      {/* Delete Confirmation Modal */}
      {confirmDeletePlant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Product"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-stone-900">
                  Delete Product from Cloud Catalogue?
                </h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <strong className="text-stone-900">&ldquo;{confirmDeletePlant.name}&rdquo;</strong>?
                  It will be removed immediately from the public storefront across all devices. If you only want to hide it temporarily, click &ldquo;Move to Draft&rdquo; instead.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setConfirmDeletePlant(null)}
                disabled={deleting}
                className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              {confirmDeletePlant.status !== 'draft' && (
                <button
                  type="button"
                  onClick={async () => {
                    await toggleProductStatus(confirmDeletePlant.id);
                    setConfirmDeletePlant(null);
                  }}
                  disabled={deleting}
                  className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
                >
                  Move to Draft Instead
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Yes, Delete Permanently</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add & Edit Catalog Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-stone-300 relative max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-stone-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#348E38] flex items-center justify-center">
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#0F4229]">
                    {editingId ? 'Edit Product & Cloud Photos' : 'Add New Cloud Catalog Listing'}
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

            <form onSubmit={(e) => void handleSaveCatalogItem(e)} className="space-y-5 text-xs">
              {/* STEP 1: PRODUCT PHOTO UPLOADER */}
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

                {/* Hidden File Input */}
                <input
                  ref={modalFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleFilesUpload(e.target.files)}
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
                    void handleFilesUpload(e.dataTransfer.files);
                  }}
                  onClick={() => modalFileInputRef.current?.click()}
                  className={`cursor-pointer border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                    isDragging
                      ? 'border-[#348E38] bg-[#E8F5E9]'
                      : 'border-[#348E38]/50 bg-white hover:border-[#348E38] hover:bg-[#E8F5E9]/40'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-2">
                    {uploadingPhoto ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <div className="font-bold text-sm text-[#0F4229]">
                    {uploadingPhoto
                      ? 'Optimizing & Uploading Photo to Cloud...'
                      : 'Tap to Upload Plant Photo from Phone / Computer'}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Supports JPG, PNG, WEBP · Automatically compressed for fast mobile loading
                  </p>
                </div>

                {/* Uploaded Photo Slots (5-Slot Grid) */}
                {galleryImages.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-stone-600">
                      Uploaded Product Gallery (Tap ★ on any photo to make it the Main Cover):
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

              {/* STEP 3: VISIBILITY, AVAILABILITY & FEATURED TOGGLES */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50 p-3.5 rounded-xl border border-stone-200">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Public Visibility
                  </label>
                  <select
                    value={publishStatus}
                    onChange={(e) =>
                      setPublishStatus(e.target.value as 'published' | 'draft')
                    }
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg bg-white font-semibold"
                  >
                    <option value="published">Published (Live on Website)</option>
                    <option value="draft">Draft (Hidden from Customers)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-2 sm:pt-5">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-[#348E38] rounded"
                  />
                  <div>
                    <span className="font-bold text-stone-800 block">Available for Order</span>
                    <span className="text-[10px] text-stone-500">Uncheck to mark Sold Out</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer pt-2 sm:pt-5">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#348E38] rounded"
                  />
                  <div>
                    <span className="font-bold text-stone-800 block">Featured Plant</span>
                    <span className="text-[10px] text-stone-500">Highlight on Homepage</span>
                  </div>
                </label>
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
                  disabled={savingForm}
                  className="px-4 py-2.5 border border-stone-300 rounded-xl font-bold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm || uploadingPhoto}
                  className="px-6 py-2.5 bg-[#348E38] hover:bg-[#2A742E] disabled:opacity-60 text-white rounded-xl font-bold shadow-xs transition-colors inline-flex items-center gap-2"
                >
                  {savingForm ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving to Cloud Database...</span>
                    </>
                  ) : editingId ? (
                    <span>Save Changes to Cloud Catalog</span>
                  ) : publishStatus === 'published' ? (
                    <span>Publish to Storefront</span>
                  ) : (
                    <span>Save as Draft</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
