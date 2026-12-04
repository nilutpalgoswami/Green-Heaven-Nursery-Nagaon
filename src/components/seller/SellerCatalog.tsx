import React, { useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { Product, ProductCategory } from '../../types/nursery';
import { 
  Plus, 
  Trash2, 
  Search, 
  Sprout, 
  Check, 
  X, 
  Sun, 
  Droplets, 
  AlertCircle,
  IndianRupee,
  Layers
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

export const SellerCatalog: React.FC = () => {
  const { products, addProduct, updateProductStock, updateProductPrice, deleteProduct } = useNursery();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<ProductCategory | 'All'>('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State for new plant
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Indoor Plants');
  const [price, setPrice] = useState('250');
  const [originalPrice, setOriginalPrice] = useState('320');
  const [stock, setStock] = useState('20');
  const [image, setImage] = useState(PRESET_IMAGES[0].path);
  const [description, setDescription] = useState('');
  const [careLevel, setCareLevel] = useState<'Easy' | 'Moderate' | 'Low Maintenance'>('Easy');
  const [sunlight, setSunlight] = useState('Bright Indirect Sunlight');
  const [badge, setBadge] = useState('New Arrival');
  const [formError, setFormError] = useState('');

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter plant name.');
      return;
    }
    const numPrice = Number(price);
    const numStock = Number(stock);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFormError('Please enter a valid price.');
      return;
    }

    addProduct({
      name: name.trim(),
      category,
      price: numPrice,
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      stock: isNaN(numStock) ? 10 : numStock,
      image,
      description: description.trim() || `${name} acclimatized for Nagaon climate.`,
      careLevel,
      sunlight,
      badge: badge.trim() || undefined,
      isSeasonal: true,
    });

    // Reset & close
    setName('');
    setDescription('');
    setShowAddModal(false);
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
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
        <div>
          <h3 className="font-bold text-base text-stone-900">
            Catalog &amp; Inventory Management
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Update live stock levels, modify pricing, and upload new plant varieties.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-[#1B4332] hover:bg-[#143326] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4 text-emerald-300" />
            <span>+ Add New Plant</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-stone-50 p-3 rounded-2xl border border-stone-200">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
          <button
            onClick={() => setFilterCat('All')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCat === 'All'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            All ({products.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                filterCat === cat
                  ? 'bg-[#1B4332] text-white'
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
                <th className="py-3 px-4">Plant &amp; Image</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Unit Price (₹)</th>
                <th className="py-3 px-4">Stock Level</th>
                <th className="py-3 px-4">Availability</th>
                <th className="py-3 px-4 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.map((plant) => (
                <tr key={plant.id} className="hover:bg-stone-50/70 transition-colors">
                  {/* Image & Title */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={plant.image}
                        alt={plant.name}
                        className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                      />
                      <div>
                        <div className="font-bold text-stone-900 text-xs">
                          {plant.name}
                        </div>
                        {plant.badge && (
                          <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.2 rounded font-medium">
                            {plant.badge}
                          </span>
                        )}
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
                      <div className="flex flex-col ml-1">
                        <button
                          onClick={() => updateProductPrice(plant.id, plant.price + 10)}
                          className="text-[10px] text-stone-400 hover:text-stone-700 leading-none"
                          title="+₹10"
                        >
                          ▲
                        </button>
                        <button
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
                        onClick={() => updateProductStock(plant.id, -1)}
                        className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold flex items-center justify-center text-xs"
                      >
                        -
                      </button>
                      <span className="font-bold font-mono text-xs w-8 text-center text-stone-900">
                        {plant.stock}
                      </span>
                      <button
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

                  {/* Delete */}
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => deleteProduct(plant.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Delete plant from catalog"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Plant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-300 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Sprout className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-stone-900">
                  Add New Variety to Catalog
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg hover:bg-stone-100 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Plant / Item Title *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Grafted Sweet Mango (Amrapali)"
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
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
                    Care Level
                  </label>
                  <select
                    value={careLevel}
                    onChange={(e) => setCareLevel(e.target.value as any)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low Maintenance">Low Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    MRP / Original (₹)
                  </label>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Initial Stock *
                  </label>
                  <input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Select Nursery Image Preset
                </label>
                <select
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                >
                  {PRESET_IMAGES.map((img) => (
                    <option key={img.path} value={img.path}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Description &amp; Care Guidance
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Details on sapling size, blooming season, and Assam weather care..."
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-stone-300 rounded-xl font-bold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B4332] text-white rounded-xl font-bold hover:bg-[#143326] shadow-sm"
                >
                  Publish to Storefront
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
