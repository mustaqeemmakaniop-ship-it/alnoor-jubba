import React, { useState } from 'react';
import { FolderTree, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { getStoreCategories } from '../../data/products';
import { useStore } from '../../context/StoreContext';

interface AdminCategoriesTabProps {
  onNotify: (msg: string) => void;
}

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({ onNotify }) => {
  const { store, addCategory, renameCategory, deleteCategory } = useStore();
  const categories = getStoreCategories(store);

  const [newName, setNewName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [deletingCat, setDeletingCat] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCategory(newName);
    if (res.ok) {
      onNotify(`Added category "${newName.trim()}"!`);
      setNewName('');
    } else {
      onNotify(res.error || 'Could not add category.');
    }
  };

  const handleRenameSave = (oldName: string) => {
    const res = renameCategory(oldName, editValue);
    if (res.ok) {
      onNotify(`Updated category "${oldName}" to "${editValue.trim()}"!`);
      setEditingCat(null);
      setEditValue('');
    } else {
      onNotify(res.error || 'Could not update category.');
    }
  };

  const startDelete = (cat: string) => {
    const fallback = categories.find((c) => c !== cat) || '';
    setDeletingCat(cat);
    setReassignTarget(fallback);
  };

  const handleDeleteConfirm = (cat: string) => {
    const res = deleteCategory(cat, reassignTarget);
    if (res.ok) {
      onNotify(`Deleted category "${cat}" cleanly.`);
      setDeletingCat(null);
    } else {
      onNotify(res.error || 'Could not delete category.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Add Category Card */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-3 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <FolderTree className="w-4 h-4 text-[#B08727]" />
          <h3 className="font-display text-lg text-[#1A1611]">Add New Category</h3>
        </div>
        <p className="text-xs text-[#6E6556]">
          Add new sections like &ldquo;Eid Collection&rdquo;, &ldquo;Sherwani&rdquo;, or &ldquo;Attar &amp; Perfumes&rdquo;. They appear immediately in your storefront filter bar and product editor.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Eid Collection"
            required
            className="flex-1 px-4 py-2.5 rounded-full bg-[#FDFBF7] border border-[#E2D1AA] text-xs focus:outline-none focus:border-[#C89F3C]"
          />
          <button
            type="submit"
            className="btn-royal-gold inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </form>

      {/* Categories List */}
      <div className="bg-white rounded-3xl border border-[#E5D7B7] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#FAF5EA] border-b border-[#EAE0CA] flex items-center justify-between text-xs">
          <span className="font-semibold text-[#5A5041]">
            Active Categories (<strong>{categories.length}</strong>)
          </span>
          <span className="text-[11px] text-[#8A7E6A]">
            Renaming automatically updates all products inside it
          </span>
        </div>

        <div className="divide-y divide-[#F2E9D6]">
          {categories.map((cat) => {
            const count = store.products.filter((p) => p.category === cat).length;
            const isEditing = editingCat === cat;
            const isDeleting = deletingCat === cat;
            const otherCats = categories.filter((c) => c !== cat);

            return (
              <div
                key={cat}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDFBF7] transition-colors"
              >
                {isEditing ? (
                  <div className="flex-1 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      aria-label={`Edit category ${cat}`}
                      className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-white border border-[#C89F3C] text-xs font-semibold text-[#1A1611] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameSave(cat)}
                      className="btn-royal-gold inline-flex items-center gap-1 px-4 py-2 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Update</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCat(null)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] text-xs font-semibold text-[#5A5041] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-display text-sm font-semibold text-[#1A1611]">
                        {cat}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF3DE] border border-[#E5CF97] text-[10px] font-bold text-[#8E6A18]">
                        {count} {count === 1 ? 'product' : 'products'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isDeleting ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {count > 0 && otherCats.length > 0 && (
                            <select
                              value={reassignTarget}
                              onChange={(e) => setReassignTarget(e.target.value)}
                              aria-label="Move products to category"
                              className="px-2.5 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#DFCCA2] text-[11px] font-semibold text-[#1A1611]"
                            >
                              {otherCats.map((oc) => (
                                <option key={oc} value={oc}>
                                  Move {count} items → {oc}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteConfirm(cat)}
                            className="px-3 py-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold cursor-pointer hover:bg-red-700"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCat(null)}
                            className="px-2.5 py-1.5 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] text-[11px] font-semibold text-[#5A5041] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCat(cat);
                              setEditValue(cat);
                              setDeletingCat(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF5EA] border border-[#D4B56A] hover:bg-[#F3E6C6] text-xs font-semibold text-[#7D5C13] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            disabled={categories.length <= 1}
                            onClick={() => startDelete(cat)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                              categories.length <= 1
                                ? 'bg-neutral-100 border-neutral-200 text-neutral-400 cursor-not-allowed'
                                : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100 cursor-pointer'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
