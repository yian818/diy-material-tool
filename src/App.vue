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
            @error="showError"
            @success="showSuccess"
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

    <Toast 
      v-model:visible="toastVisible"
      :message="toastMessage"
      :type="toastType"
      :duration="toastDuration"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import CategoryList from './components/CategoryList.vue'
import MaterialList from './components/MaterialList.vue'
import MaterialForm from './components/MaterialForm.vue'
import CategoryForm from './components/CategoryForm.vue'
import UsageRecordModal from './components/UsageRecordModal.vue'
import Toast from './components/Toast.vue'
import { storage, generateId } from './utils/storage.js'

const categories = ref([])
const materials = ref([])
const usageRecords = ref([])
const selectedCategory = ref(null)
const showMaterialModal = ref(false)
const showCategoryModal = ref(false)
const showRecordModal = ref(false)
const editingMaterial = ref(null)
const selectedMaterial = ref(null)

const toastVisible = ref(false)
const toastMessage = ref('')
const toastType = ref('info')
const toastDuration = ref(3000)

const showToast = (message, type = 'info', duration = 3000) => {
  toastMessage.value = message
  toastType.value = type
  toastDuration.value = duration
  toastVisible.value = true
}

const showError = (message) => {
  showToast(message, 'error')
}

const showSuccess = (message) => {
  showToast(message, 'success')
}

const showWarning = (message) => {
  showToast(message, 'warning')
}

const showInfo = (message) => {
  showToast(message, 'info')
}

const filteredMaterials = computed(() => {
  if (!selectedCategory.value) {
    return materials.value
  }
  return materials.value.filter(m => {
    if (!m.categoryId && selectedCategory.value === '') {
      return true
    }
    return m.categoryId === selectedCategory.value
  })
})

const loadData = () => {
  try {
    categories.value = storage.getCategories()
    materials.value = storage.getMaterials()
    usageRecords.value = storage.getUsageRecords()
    console.log('[App] 数据加载成功')
  } catch (error) {
    console.error('[App] 数据加载失败:', error)
    showError('数据加载失败，请刷新页面重试')
  }
}

const saveData = () => {
  try {
    const categoriesSaved = storage.setCategories(categories.value)
    const materialsSaved = storage.setMaterials(materials.value)
    const recordsSaved = storage.setUsageRecords(usageRecords.value)
    
    if (!categoriesSaved || !materialsSaved || !recordsSaved) {
      throw new Error('部分数据保存失败')
    }
    
    console.log('[App] 数据保存成功')
    return true
  } catch (error) {
    console.error('[App] 数据保存失败:', error)
    showError('数据保存失败：' + (error.message || '未知错误'))
    return false
  }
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
  if (!material) {
    showError('无效的材料数据')
    return
  }
  editingMaterial.value = { ...material }
  showMaterialModal.value = true
}

const handleSaveMaterial = (materialData) => {
  if (!materialData || !materialData.name || !materialData.name.trim()) {
    showError('材料名称不能为空')
    return
  }
  
  if (materialData.initialQuantity === undefined || materialData.initialQuantity < 0) {
    showError('初始数量必须是非负数')
    return
  }
  
  try {
    if (editingMaterial.value) {
      const index = materials.value.findIndex(m => m.id === editingMaterial.value.id)
      if (index === -1) {
        showError('未找到要编辑的材料')
        return
      }
      materials.value[index] = { 
        ...materials.value[index], 
        ...materialData, 
        updatedAt: Date.now() 
      }
      showSuccess('材料更新成功')
    } else {
      const newMaterial = {
        id: generateId(),
        ...materialData,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
      materials.value.push(newMaterial)
      showSuccess('材料添加成功')
    }
    
    const saved = saveData()
    if (saved) {
      closeMaterialModal()
    }
  } catch (error) {
    console.error('[App] 保存材料失败:', error)
    showError('保存材料失败：' + (error.message || '未知错误'))
  }
}

const handleDeleteMaterial = (materialId) => {
  if (!materialId) {
    showError('无效的材料ID')
    return
  }
  
  const material = materials.value.find(m => m.id === materialId)
  if (!material) {
    showError('未找到该材料')
    return
  }
  
  materials.value = materials.value.filter(m => m.id !== materialId)
  usageRecords.value = usageRecords.value.filter(r => r.materialId !== materialId)
  
  const saved = saveData()
  if (saved) {
    showSuccess(`材料"${material.name}"已删除`)
  }
}

const handleUpdateQuantity = ({ materialId, quantityChange, note }) => {
  if (!materialId) {
    showError('无效的材料ID')
    return
  }
  
  if (quantityChange === undefined || quantityChange === null) {
    showError('数量变更不能为空')
    return
  }
  
  const material = materials.value.find(m => m.id === materialId)
  if (!material) {
    showError('未找到该材料')
    return
  }
  
  const newQuantity = material.currentQuantity + quantityChange
  
  if (newQuantity < 0) {
    showError('余量不能为负数')
    return
  }
  
  material.currentQuantity = newQuantity
  material.updatedAt = Date.now()
  
  const record = {
    id: generateId(),
    materialId,
    quantityChange,
    note: note || (quantityChange > 0 ? '入库' : '使用'),
    createdAt: Date.now()
  }
  usageRecords.value.unshift(record)
  
  const saved = saveData()
  if (saved) {
    const action = quantityChange > 0 ? '入库' : '使用'
    showSuccess(`${material.name} ${action} ${Math.abs(quantityChange)} 个`)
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
  if (!categoryName || !categoryName.trim()) {
    showError('分类名称不能为空')
    return
  }
  
  const trimmedName = categoryName.trim()
  
  if (categories.value.some(c => c.name === trimmedName)) {
    showError('该分类已存在')
    return
  }
  
  try {
    const newCategory = {
      id: generateId(),
      name: trimmedName,
      createdAt: Date.now()
    }
    categories.value.push(newCategory)
    
    const saved = saveData()
    if (saved) {
      showSuccess(`分类"${trimmedName}"添加成功`)
      closeCategoryModal()
    }
  } catch (error) {
    console.error('[App] 保存分类失败:', error)
    showError('保存分类失败：' + (error.message || '未知错误'))
  }
}

const handleDeleteCategory = (categoryId) => {
  if (!categoryId) {
    showError('无效的分类ID')
    return
  }
  
  const hasMaterials = materials.value.some(m => m.categoryId === categoryId)
  if (hasMaterials) {
    showWarning('该分类下还有材料，无法删除')
    return
  }
  
  const category = categories.value.find(c => c.id === categoryId)
  if (!category) {
    showError('未找到该分类')
    return
  }
  
  categories.value = categories.value.filter(c => c.id !== categoryId)
  
  if (selectedCategory.value === categoryId) {
    selectedCategory.value = null
  }
  
  const saved = saveData()
  if (saved) {
    showSuccess(`分类"${category.name}"已删除`)
  }
}

const handleViewRecords = (material) => {
  if (!material) {
    showError('无效的材料数据')
    return
  }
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
