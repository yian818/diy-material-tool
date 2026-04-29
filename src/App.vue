<template>
  <div class="container">
    <header class="header">
      <h1>🎨 DIY材料收纳工具</h1>
      <div class="header-actions">
        <button class="btn btn-outline" @click="handleExport">
          📤 导出数据
        </button>
        <button class="btn btn-primary" @click="openAddModal">
          ➕ 添加材料
        </button>
      </div>
    </header>

    <div class="row">
      <div class="col">
        <div class="card">
          <CategoryList 
            :categories="categories"
            :selected-category="selectedCategory"
            :material-counts="categoryMaterialCounts"
            @select-category="handleSelectCategory"
            @add-category="openCategoryModal"
            @delete-category="handleDeleteCategory"
          />
        </div>
      </div>
      <div class="col" style="flex: 3;">
        <div class="card">
          <MaterialList 
            :materials="sortedMaterials"
            :categories="categories"
            :loading="isLoading"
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

    <ConfirmDialog 
      v-if="showConfirm"
      :title="confirmConfig.title"
      :message="confirmConfig.message"
      :confirm-text="confirmConfig.confirmText"
      :cancel-text="confirmConfig.cancelText"
      :type="confirmConfig.type"
      @confirm="handleConfirm"
      @cancel="closeConfirm"
    />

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
      :records="materialUsageRecords"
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
import { ref, computed, onMounted, watch, shallowRef } from 'vue'
import CategoryList from './components/CategoryList.vue'
import MaterialList from './components/MaterialList.vue'
import MaterialForm from './components/MaterialForm.vue'
import CategoryForm from './components/CategoryForm.vue'
import UsageRecordModal from './components/UsageRecordModal.vue'
import Toast from './components/Toast.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import { 
  storage, 
  generateId, 
  createMaterialIndex, 
  CURRENT_VERSION,
  migrateData,
  safeNumber,
  isEmpty
} from './utils/storage.js'

const isLoading = ref(true)
const categories = ref([])
const materials = ref([])
const usageRecords = ref([])
const selectedCategory = ref(null)
const showMaterialModal = ref(false)
const showCategoryModal = ref(false)
const showRecordModal = ref(false)
const showConfirm = ref(false)
const editingMaterial = ref(null)
const selectedMaterial = ref(null)

const toastVisible = ref(false)
const toastMessage = ref('')
const toastType = ref('info')
const toastDuration = ref(3000)

const confirmConfig = ref({
  title: '确认操作',
  message: '确定要执行此操作吗？',
  confirmText: '确定',
  cancelText: '取消',
  type: 'warning',
  resolve: null
})

const materialIndex = shallowRef(null)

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

const showConfirmDialog = (config) => {
  return new Promise((resolve) => {
    confirmConfig.value = {
      title: config.title || '确认操作',
      message: config.message || '确定要执行此操作吗？',
      confirmText: config.confirmText || '确定',
      cancelText: config.cancelText || '取消',
      type: config.type || 'warning',
      resolve
    }
    showConfirm.value = true
  })
}

const handleConfirm = () => {
  if (confirmConfig.value.resolve) {
    confirmConfig.value.resolve(true)
  }
  showConfirm.value = false
}

const closeConfirm = () => {
  if (confirmConfig.value.resolve) {
    confirmConfig.value.resolve(false)
  }
  showConfirm.value = false
}

const updateMaterialIndex = () => {
  try {
    materialIndex.value = createMaterialIndex(materials.value)
    console.log('[App] 材料索引已更新，共', materials.value.length, '个材料')
  } catch (error) {
    console.error('[App] 更新材料索引失败:', error)
    materialIndex.value = {
      byId: new Map(),
      byName: new Map(),
      getById: () => null,
      getByName: () => [],
      checkDuplicate: () => false
    }
  }
}

const categoryMaterialCounts = computed(() => {
  const counts = { all: materials.value.length }
  
  materials.value.forEach(m => {
    const catId = m.categoryId || 'uncategorized'
    counts[catId] = (counts[catId] || 0) + 1
  })
  
  return counts
})

const filteredMaterials = computed(() => {
  if (!selectedCategory.value) {
    return materials.value
  }
  
  return materials.value.filter(m => {
    if (selectedCategory.value === 'uncategorized') {
      return !m.categoryId || m.categoryId === ''
    }
    return m.categoryId === selectedCategory.value
  })
})

const sortedMaterials = computed(() => {
  return [...filteredMaterials.value].sort((a, b) => {
    const aPercent = a.initialQuantity > 0 ? (a.currentQuantity / a.initialQuantity) : 0
    const bPercent = b.initialQuantity > 0 ? (b.currentQuantity / b.initialQuantity) : 0
    return aPercent - bPercent
  })
})

const materialUsageRecords = computed(() => {
  if (!selectedMaterial.value) return []
  return usageRecords.value
    .filter(r => r.materialId === selectedMaterial.value.id)
    .sort((a, b) => b.createdAt - a.createdAt)
})

const saveData = () => {
  try {
    const categoriesSaved = storage.setCategories(categories.value)
    const materialsSaved = storage.setMaterials(materials.value)
    const recordsSaved = storage.setUsageRecords(usageRecords.value)
    const versionSaved = storage.setVersion(CURRENT_VERSION)
    
    if (!categoriesSaved || !materialsSaved || !recordsSaved || !versionSaved) {
      throw new Error('部分数据保存失败')
    }
    
    console.log('[App] 数据保存成功')
    updateMaterialIndex()
    return true
  } catch (error) {
    console.error('[App] 数据保存失败:', error)
    showError('数据保存失败：' + (error.message || '未知错误'))
    return false
  }
}

const loadData = () => {
  try {
    isLoading.value = true
    
    const version = storage.getVersion()
    let categoriesData = storage.getCategories()
    let materialsData = storage.getMaterials()
    let recordsData = storage.getUsageRecords()
    
    if (version !== CURRENT_VERSION) {
      const migrated = migrateData(version, {
        categories: categoriesData,
        materials: materialsData,
        usageRecords: recordsData
      })
      categoriesData = migrated.categories
      materialsData = migrated.materials
      recordsData = migrated.usageRecords
      
      console.log('[App] 数据已迁移')
    }
    
    categories.value = categoriesData
    materials.value = materialsData
    usageRecords.value = recordsData
    
    updateMaterialIndex()
    
    console.log('[App] 数据加载成功')
    showInfo('数据加载完成')
  } catch (error) {
    console.error('[App] 数据加载失败:', error)
    showError('数据加载失败，请刷新页面重试')
  } finally {
    isLoading.value = false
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

const checkDuplicateMaterial = (name, excludeId = null) => {
  if (!materialIndex.value) return false
  return materialIndex.value.checkDuplicate(name, excludeId)
}

const handleSaveMaterial = async (materialData) => {
  if (!materialData || isEmpty(materialData.name)) {
    showError('材料名称不能为空')
    return
  }
  
  const name = materialData.name.trim()
  const excludeId = editingMaterial.value ? editingMaterial.value.id : null
  
  if (checkDuplicateMaterial(name, excludeId)) {
    const confirmed = await showConfirmDialog({
      title: '材料名称重复',
      message: `已存在名为"${name}"的材料，是否继续保存？`,
      confirmText: '继续保存',
      cancelText: '取消',
      type: 'warning'
    })
    
    if (!confirmed) {
      return
    }
  }
  
  try {
    if (editingMaterial.value) {
      const index = materials.value.findIndex(m => m.id === editingMaterial.value.id)
      if (index === -1) {
        showError('未找到要编辑的材料')
        return
      }
      
      const oldMaterial = materials.value[index]
      const quantityDiff = materialData.initialQuantity - oldMaterial.initialQuantity
      
      materials.value[index] = { 
        ...oldMaterial, 
        ...materialData,
        name,
        currentQuantity: oldMaterial.currentQuantity + quantityDiff,
        updatedAt: Date.now() 
      }
      
      if (quantityDiff !== 0) {
        const record = {
          id: generateId(),
          materialId: oldMaterial.id,
          quantityChange: quantityDiff,
          note: quantityDiff > 0 ? '调整初始数量（增加）' : '调整初始数量（减少）',
          createdAt: Date.now()
        }
        usageRecords.value.unshift(record)
      }
      
      showSuccess('材料更新成功')
    } else {
      const newMaterial = {
        id: generateId(),
        ...materialData,
        name,
        currentQuantity: materialData.initialQuantity,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
      materials.value.push(newMaterial)
      
      const record = {
        id: generateId(),
        materialId: newMaterial.id,
        quantityChange: newMaterial.initialQuantity,
        note: '初始入库',
        createdAt: Date.now()
      }
      usageRecords.value.unshift(record)
      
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

const handleDeleteMaterial = async (materialId) => {
  if (isEmpty(materialId)) {
    showError('无效的材料ID')
    return
  }
  
  const material = materials.value.find(m => m.id === materialId)
  if (!material) {
    showError('未找到该材料')
    return
  }
  
  const confirmed = await showConfirmDialog({
    title: '确认删除',
    message: `确定要删除材料"${material.name}"吗？\n此操作不可恢复。`,
    confirmText: '删除',
    cancelText: '取消',
    type: 'danger'
  })
  
  if (!confirmed) return
  
  materials.value = materials.value.filter(m => m.id !== materialId)
  usageRecords.value = usageRecords.value.filter(r => r.materialId !== materialId)
  
  const saved = saveData()
  if (saved) {
    showSuccess(`材料"${material.name}"已删除`)
  }
}

const handleUpdateQuantity = async ({ materialId, quantityChange, note }) => {
  if (isEmpty(materialId)) {
    showError('无效的材料ID')
    return
  }
  
  if (quantityChange === undefined || quantityChange === null || isNaN(quantityChange)) {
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
  
  if (newQuantity === 0 && quantityChange < 0) {
    const confirmed = await showConfirmDialog({
      title: '余量即将耗尽',
      message: `材料"${material.name}"使用后余量将为0，是否继续？`,
      confirmText: '继续',
      cancelText: '取消',
      type: 'warning'
    })
    
    if (!confirmed) return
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
    
    if (newQuantity === 0) {
      showWarning(`材料"${material.name}"已耗尽`)
    } else if (material.initialQuantity > 0 && (newQuantity / material.initialQuantity) <= 0.1) {
      showWarning(`材料"${material.name}"余量不足10%`)
    }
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

const handleSaveCategory = async (categoryName) => {
  if (isEmpty(categoryName)) {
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

const handleDeleteCategory = async (categoryId) => {
  if (isEmpty(categoryId)) {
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
  
  const confirmed = await showConfirmDialog({
    title: '确认删除',
    message: `确定要删除分类"${category.name}"吗？`,
    confirmText: '删除',
    cancelText: '取消',
    type: 'danger'
  })
  
  if (!confirmed) return
  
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

const handleExport = () => {
  try {
    const exportData = {
      version: CURRENT_VERSION,
      exportDate: Date.now(),
      categories: categories.value,
      materials: materials.value,
      usageRecords: usageRecords.value
    }
    
    const jsonStr = JSON.stringify(exportData, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `diy-materials-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showSuccess('数据导出成功')
  } catch (error) {
    console.error('[App] 导出数据失败:', error)
    showError('导出数据失败：' + (error.message || '未知错误'))
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.header-actions {
  display: flex;
  gap: 12px;
}
</style>
