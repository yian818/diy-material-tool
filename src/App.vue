<template>
  <div class="container">
    <header class="header">
      <h1>🎨 DIY材料收纳工具</h1>
      <button class="btn btn-primary" @click="openAddModal">
        ➕ 添加材料
      </button>
    </header>

    <div class="row">
      <div class="col">
        <div class="card">
          <CategoryList 
            :categories="categories"
            :selected-category="selectedCategory"
            @select-category="handleSelectCategory"
            @add-category="openCategoryModal"
            @delete-category="handleDeleteCategory"
          />
        </div>
      </div>
      <div class="col" style="flex: 3;">
        <div class="card">
          <MaterialList 
            :materials="filteredMaterials"
            :categories="categories"
            @edit-material="handleEditMaterial"
            @delete-material="handleDeleteMaterial"
            @update-quantity="handleUpdateQuantity"
            @view-records="handleViewRecords"
          />
        </div>
      </div>
    </div>

    <MaterialForm 
      v-if="showMaterialModal"
      :material="editingMaterial"
      :categories="categories"
      @save="handleSaveMaterial"
      @cancel="closeMaterialModal"
      @add-category="openCategoryModal"
    />

    <CategoryForm 
      v-if="showCategoryModal"
      :categories="categories"
      @save="handleSaveCategory"
      @cancel="closeCategoryModal"
    />

    <UsageRecordModal 
      v-if="showRecordModal"
      :material="selectedMaterial"
      :records="usageRecords"
      @close="closeRecordModal"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import CategoryList from './components/CategoryList.vue'
import MaterialList from './components/MaterialList.vue'
import MaterialForm from './components/MaterialForm.vue'
import CategoryForm from './components/CategoryForm.vue'
import UsageRecordModal from './components/UsageRecordModal.vue'
import { storage, STORAGE_KEYS } from './utils/storage.js'

const categories = ref([])
const materials = ref([])
const usageRecords = ref([])
const selectedCategory = ref(null)
const showMaterialModal = ref(false)
const showCategoryModal = ref(false)
const showRecordModal = ref(false)
const editingMaterial = ref(null)
const selectedMaterial = ref(null)

const filteredMaterials = computed(() => {
  if (!selectedCategory.value) {
    return materials.value
  }
  return materials.value.filter(m => m.categoryId === selectedCategory.value)
})

const loadData = () => {
  categories.value = storage.get(STORAGE_KEYS.CATEGORIES, [])
  materials.value = storage.get(STORAGE_KEYS.MATERIALS, [])
  usageRecords.value = storage.get(STORAGE_KEYS.USAGE_RECORDS, [])
}

const saveData = () => {
  storage.set(STORAGE_KEYS.CATEGORIES, categories.value)
  storage.set(STORAGE_KEYS.MATERIALS, materials.value)
  storage.set(STORAGE_KEYS.USAGE_RECORDS, usageRecords.value)
}

const openAddModal = () => {
  editingMaterial.value = null
  showMaterialModal.value = true
}

const closeMaterialModal = () => {
  showMaterialModal.value = false
  editingMaterial.value = null
}

const handleEditMaterial = (material) => {
  editingMaterial.value = { ...material }
  showMaterialModal.value = true
}

const handleSaveMaterial = (materialData) => {
  if (editingMaterial.value) {
    const index = materials.value.findIndex(m => m.id === editingMaterial.value.id)
    if (index !== -1) {
      materials.value[index] = { ...materials.value[index], ...materialData, updatedAt: Date.now() }
    }
  } else {
    const newMaterial = {
      id: Date.now().toString(),
      ...materialData,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    materials.value.push(newMaterial)
  }
  saveData()
  closeMaterialModal()
}

const handleDeleteMaterial = (materialId) => {
  if (confirm('确定要删除这个材料吗？')) {
    materials.value = materials.value.filter(m => m.id !== materialId)
    usageRecords.value = usageRecords.value.filter(r => r.materialId !== materialId)
    saveData()
  }
}

const handleUpdateQuantity = ({ materialId, quantityChange, note }) => {
  const material = materials.value.find(m => m.id === materialId)
  if (material) {
    const newQuantity = material.currentQuantity + quantityChange
    if (newQuantity < 0) {
      alert('余量不能为负数！')
      return
    }
    material.currentQuantity = newQuantity
    material.updatedAt = Date.now()
    
    const record = {
      id: Date.now().toString(),
      materialId,
      quantityChange,
      note,
      createdAt: Date.now()
    }
    usageRecords.value.unshift(record)
    
    saveData()
  }
}

const openCategoryModal = () => {
  showCategoryModal.value = true
}

const closeCategoryModal = () => {
  showCategoryModal.value = false
}

const handleSelectCategory = (categoryId) => {
  selectedCategory.value = selectedCategory.value === categoryId ? null : categoryId
}

const handleSaveCategory = (categoryName) => {
  if (!categoryName.trim()) {
    alert('请输入分类名称')
    return
  }
  if (categories.value.some(c => c.name === categoryName.trim())) {
    alert('该分类已存在')
    return
  }
  
  const newCategory = {
    id: Date.now().toString(),
    name: categoryName.trim(),
    createdAt: Date.now()
  }
  categories.value.push(newCategory)
  saveData()
  closeCategoryModal()
}

const handleDeleteCategory = (categoryId) => {
  const hasMaterials = materials.value.some(m => m.categoryId === categoryId)
  if (hasMaterials) {
    alert('该分类下还有材料，无法删除')
    return
  }
  if (confirm('确定要删除这个分类吗？')) {
    categories.value = categories.value.filter(c => c.id !== categoryId)
    if (selectedCategory.value === categoryId) {
      selectedCategory.value = null
    }
    saveData()
  }
}

const handleViewRecords = (material) => {
  selectedMaterial.value = material
  showRecordModal.value = true
}

const closeRecordModal = () => {
  showRecordModal.value = false
  selectedMaterial.value = null
}

onMounted(() => {
  loadData()
})
</script>
