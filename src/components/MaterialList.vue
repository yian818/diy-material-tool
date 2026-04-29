<template>
  <div class="material-list">
    <div class="material-header">
      <h3>📋 材料列表</h3>
      <span class="material-count">共 {{ materials.length }} 个材料</span>
    </div>
    
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>
    
    <div v-else-if="materials.length === 0" class="empty-state">
      <p>暂无材料</p>
      <p class="hint">点击上方"添加材料"按钮开始录入</p>
    </div>
    
    <div v-else class="material-grid">
      <div 
        v-for="material in materials" 
        :key="material.id"
        class="material-card"
      >
        <div class="material-card-header">
          <h4 class="material-name">{{ material.name }}</h4>
          <div class="material-actions">
            <button 
              class="btn btn-sm btn-outline"
              @click="emit('edit-material', material)"
              title="编辑"
            >
              ✏️
            </button>
            <button 
              class="btn btn-sm btn-outline"
              @click="emit('view-records', material)"
              title="查看记录"
            >
              📜
            </button>
            <button 
              class="btn btn-sm btn-danger"
              @click="handleDelete(material.id)"
              title="删除"
            >
              🗑️
            </button>
          </div>
        </div>
        
        <div class="material-card-body">
          <div class="material-info">
            <div class="info-item">
              <span class="info-label">分类：</span>
              <span class="tag tag-primary">{{ getCategoryName(material.categoryId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">单位：</span>
              <span class="info-value">{{ material.unit || '个' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">初始数量：</span>
              <span class="info-value">{{ material.initialQuantity }}</span>
            </div>
          </div>
          
          <div class="material-quantity">
            <div class="quantity-header">
              <span class="info-label">当前余量：</span>
              <span class="quantity-value" :class="getQuantityClass(material)">
                {{ material.currentQuantity }}
                <span class="quantity-unit">{{ material.unit || '个' }}</span>
              </span>
            </div>
            
            <div class="progress-bar">
              <div 
                class="progress-bar-fill"
                :class="getProgressClass(material)"
                :style="{ width: getProgressPercent(material) + '%' }"
              ></div>
            </div>
            
            <div class="quantity-actions">
              <div class="quantity-input-group">
                <input 
                  type="number"
                  v-model.number="changeAmount[material.id]"
                  :min="1"
                  class="form-input"
                  style="width: 80px;"
                  placeholder="数量"
                  @keydown.enter="handleQuickAction(material)"
                />
                <button 
                  class="btn btn-sm btn-success"
                  @click="handleAddQuantity(material)"
                >
                  入库
                </button>
                <button 
                  class="btn btn-sm btn-warning"
                  @click="handleUseQuantity(material)"
                >
                  使用
                </button>
              </div>
            </div>
          </div>
          
          <div v-if="material.description" class="material-description">
            <span class="info-label">备注：</span>
            <span class="info-value">{{ material.description }}</span>
          </div>
        </div>
        
        <div class="material-card-footer">
          <span class="date-info">更新于：{{ formatDate(material.updatedAt) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { formatDate } from '../utils/storage.js'

const props = defineProps({
  materials: {
    type: Array,
    required: true,
    default: () => []
  },
  categories: {
    type: Array,
    required: true,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['edit-material', 'delete-material', 'update-quantity', 'view-records', 'error', 'success'])

const changeAmount = reactive({})

const getCategoryName = (categoryId) => {
  if (!categoryId) return '未分类'
  const category = props.categories.find(c => c.id === categoryId)
  return category ? category.name : '未分类'
}

const getQuantityPercent = (material) => {
  if (!material || material.initialQuantity === undefined || material.initialQuantity === null) {
    return 0
  }
  if (material.initialQuantity === 0) {
    return material.currentQuantity > 0 ? 100 : 0
  }
  return (material.currentQuantity / material.initialQuantity) * 100
}

const getQuantityClass = (material) => {
  const percent = getQuantityPercent(material)
  if (material.currentQuantity === 0) return 'danger'
  if (percent <= 10) return 'danger'
  if (percent <= 30) return 'warning'
  return 'success'
}

const getProgressClass = (material) => {
  const percent = getQuantityPercent(material)
  if (material.currentQuantity === 0) return 'danger'
  if (percent <= 10) return 'danger'
  if (percent <= 30) return 'warning'
  return 'success'
}

const getProgressPercent = (material) => {
  const percent = getQuantityPercent(material)
  return Math.min(percent, 100)
}

const getAmount = (materialId) => {
  const value = changeAmount[materialId]
  if (value === undefined || value === null || value === '') {
    return 0
  }
  const num = Number(value)
  return isNaN(num) ? 0 : Math.floor(num)
}

const validateAmount = (amount) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, message: '请输入有效的数量（必须是大于0的整数）' }
  }
  if (!Number.isInteger(amount)) {
    return { valid: false, message: '数量必须是整数' }
  }
  return { valid: true, message: '' }
}

const handleAddQuantity = (material) => {
  const amount = getAmount(material.id)
  const validation = validateAmount(amount)
  
  if (!validation.valid) {
    emit('error', validation.message)
    return
  }
  
  emit('update-quantity', {
    materialId: material.id,
    quantityChange: amount,
    note: '入库'
  })
  
  changeAmount[material.id] = ''
}

const handleUseQuantity = (material) => {
  const amount = getAmount(material.id)
  const validation = validateAmount(amount)
  
  if (!validation.valid) {
    emit('error', validation.message)
    return
  }
  
  if (amount > material.currentQuantity) {
    emit('error', `使用数量不能超过当前余量（当前余量：${material.currentQuantity}）`)
    return
  }
  
  emit('update-quantity', {
    materialId: material.id,
    quantityChange: -amount,
    note: '使用'
  })
  
  changeAmount[material.id] = ''
}

const handleQuickAction = (material) => {
  const amount = getAmount(material.id)
  if (amount > 0) {
    if (amount <= material.currentQuantity) {
      handleUseQuantity(material)
    } else {
      emit('error', '数量超过当前余量，请点击"入库"按钮')
    }
  }
}

const handleDelete = (materialId) => {
  emit('delete-material', materialId)
}
</script>

<style scoped>
.material-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.material-header h3 {
  font-size: 16px;
  font-weight: 600;
}

.material-count {
  color: var(--text-secondary);
  font-size: 14px;
}

.material-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.material-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  overflow: hidden;
  transition: box-shadow 0.2s ease;
}

.material-card:hover {
  box-shadow: var(--shadow);
}

.material-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--background);
  border-bottom: 1px solid var(--border-color);
}

.material-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.material-actions {
  display: flex;
  gap: 4px;
}

.material-card-body {
  padding: 16px;
}

.material-info {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
}

.material-quantity {
  background: var(--background);
  padding: 12px;
  border-radius: var(--radius);
}

.quantity-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.quantity-value {
  font-size: 18px;
  font-weight: 600;
}

.quantity-value.success {
  color: var(--success-color);
}

.quantity-value.warning {
  color: var(--warning-color);
}

.quantity-value.danger {
  color: var(--danger-color);
}

.quantity-unit {
  font-size: 12px;
  font-weight: normal;
}

.quantity-actions {
  margin-top: 12px;
}

.quantity-input-group {
  display: flex;
  gap: 8px;
  align-items: center;
}

.material-description {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.material-card-footer {
  padding: 8px 16px;
  background: var(--background);
  border-top: 1px solid var(--border-color);
}

.date-info {
  font-size: 12px;
  color: var(--text-secondary);
}

.hint {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 8px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
