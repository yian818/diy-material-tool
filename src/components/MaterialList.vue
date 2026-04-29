<template>
  <div class="material-list">
    <div class="material-header">
      <h3>📋 材料列表</h3>
      <span class="material-count">共 {{ materials.length }} 个材料</span>
    </div>
    
    <div v-if="materials.length === 0" class="empty-state">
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
              @click="$emit('edit-material', material)"
              title="编辑"
            >
              ✏️
            </button>
            <button 
              class="btn btn-sm btn-outline"
              @click="$emit('view-records', material)"
              title="查看记录"
            >
              📜
            </button>
            <button 
              class="btn btn-sm btn-danger"
              @click="$emit('delete-material', material.id)"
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
                  v-model="changeAmount[material.id]"
                  :min="1"
                  class="form-input"
                  style="width: 80px;"
                  placeholder="数量"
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
import { ref } from 'vue'
import { formatDate } from '../utils/storage.js'

const props = defineProps({
  materials: {
    type: Array,
    required: true
  },
  categories: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['edit-material', 'delete-material', 'update-quantity', 'view-records'])

const changeAmount = ref({})

const getCategoryName = (categoryId) => {
  const category = props.categories.find(c => c.id === categoryId)
  return category ? category.name : '未分类'
}

const getQuantityClass = (material) => {
  const percent = (material.currentQuantity / material.initialQuantity) * 100
  if (percent <= 10) return 'danger'
  if (percent <= 30) return 'warning'
  return 'success'
}

const getProgressClass = (material) => {
  const percent = (material.currentQuantity / material.initialQuantity) * 100
  if (percent <= 10) return 'danger'
  if (percent <= 30) return 'warning'
  return 'success'
}

const getProgressPercent = (material) => {
  return Math.min((material.currentQuantity / material.initialQuantity) * 100, 100)
}

const handleAddQuantity = (material) => {
  const amount = parseInt(changeAmount.value[material.id]) || 0
  if (amount <= 0) {
    alert('请输入有效的数量')
    return
  }
  emit('update-quantity', {
    materialId: material.id,
    quantityChange: amount,
    note: '入库'
  })
  changeAmount.value[material.id] = ''
}

const handleUseQuantity = (material) => {
  const amount = parseInt(changeAmount.value[material.id]) || 0
  if (amount <= 0) {
    alert('请输入有效的数量')
    return
  }
  if (amount > material.currentQuantity) {
    alert('使用数量不能超过当前余量')
    return
  }
  emit('update-quantity', {
    materialId: material.id,
    quantityChange: -amount,
    note: '使用'
  })
  changeAmount.value[material.id] = ''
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
</style>
