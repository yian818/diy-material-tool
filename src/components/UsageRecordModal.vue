<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal" style="max-width: 600px;">
      <div class="modal-header">
        <h2>📜 使用记录 - {{ material?.name }}</h2>
        <button class="modal-close" @click="$emit('close')">&times;</button>
      </div>
      
      <div class="modal-body">
        <div v-if="materialRecords.length === 0" class="empty-state">
          <p>暂无使用记录</p>
        </div>
        
        <div v-else class="record-list">
          <div 
            v-for="record in materialRecords" 
            :key="record.id"
            class="record-item"
            :class="record.quantityChange > 0 ? 'inbound' : 'outbound'"
          >
            <div class="record-icon">
              <span v-if="record.quantityChange > 0">⬆️</span>
              <span v-else>⬇️</span>
            </div>
            
            <div class="record-content">
              <div class="record-type">
                <span :class="record.quantityChange > 0 ? 'type-in' : 'type-out'">
                  {{ record.quantityChange > 0 ? '入库' : '使用' }}
                </span>
                <span class="record-quantity">
                  {{ Math.abs(record.quantityChange) }} {{ material?.unit || '个' }}
                </span>
              </div>
              
              <div v-if="record.note" class="record-note">
                备注：{{ record.note }}
              </div>
              
              <div class="record-time">
                {{ formatDate(record.createdAt) }}
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="material" class="material-summary">
          <div class="summary-item">
            <span class="summary-label">当前余量：</span>
            <span class="summary-value">
              {{ material.currentQuantity }} {{ material.unit || '个' }}
            </span>
          </div>
          <div class="summary-item">
            <span class="summary-label">初始数量：</span>
            <span class="summary-value">
              {{ material.initialQuantity }} {{ material.unit || '个' }}
            </span>
          </div>
        </div>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" @click="$emit('close')">
          关闭
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatDate } from '../utils/storage.js'

const props = defineProps({
  material: {
    type: Object,
    default: null
  },
  records: {
    type: Array,
    default: () => []
  }
})

defineEmits(['close'])

const materialRecords = computed(() => {
  if (!props.material) return []
  return props.records
    .filter(r => r.materialId === props.material.id)
    .sort((a, b) => b.createdAt - a.createdAt)
})
</script>

<style scoped>
.record-list {
  max-height: 400px;
  overflow-y: auto;
}

.record-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius);
  margin-bottom: 8px;
  background: var(--background);
  border-left: 4px solid var(--border-color);
}

.record-item.inbound {
  border-left-color: var(--success-color);
}

.record-item.outbound {
  border-left-color: var(--warning-color);
}

.record-icon {
  font-size: 20px;
  display: flex;
  align-items: center;
}

.record-content {
  flex: 1;
}

.record-type {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.type-in {
  padding: 2px 8px;
  background: rgba(16, 185, 129, 0.1);
  color: var(--success-color);
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.type-out {
  padding: 2px 8px;
  background: rgba(245, 158, 11, 0.1);
  color: var(--warning-color);
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.record-quantity {
  font-weight: 600;
  color: var(--text-primary);
}

.record-note {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.record-time {
  font-size: 12px;
  color: var(--text-secondary);
}

.material-summary {
  display: flex;
  gap: 24px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.summary-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.summary-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}
</style>
