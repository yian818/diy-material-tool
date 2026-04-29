<template>
  <div class="category-list">
    <div class="category-header">
      <h3>📁 分类</h3>
      <button class="btn btn-sm btn-outline" @click="emit('add-category')">
        ➕ 添加
      </button>
    </div>
    
    <ul class="category-items">
      <li 
        class="category-item"
        :class="{ active: !selectedCategory }"
        @click="emit('select-category', null)"
      >
        <span class="category-name">全部材料</span>
        <span class="category-count">{{ materialCounts.all || 0 }}</span>
      </li>
      
      <li 
        v-if="hasUncategorized"
        class="category-item"
        :class="{ active: selectedCategory === 'uncategorized' }"
        @click="emit('select-category', 'uncategorized')"
      >
        <span class="category-name">未分类</span>
        <span class="category-count">{{ materialCounts.uncategorized || 0 }}</span>
      </li>
      
      <li 
        v-for="category in categories" 
        :key="category.id"
        class="category-item"
        :class="{ active: selectedCategory === category.id }"
      >
        <span 
          class="category-name"
          @click="emit('select-category', category.id)"
        >
          {{ category.name }}
        </span>
        <span class="category-count">{{ materialCounts[category.id] || 0 }}</span>
        <button 
          class="btn btn-sm btn-danger"
          @click.stop="handleDelete(category)"
        >
          ✕
        </button>
      </li>
    </ul>
    
    <div v-if="categories.length === 0" class="empty-state">
      <p>暂无分类</p>
      <button class="btn btn-primary" @click="emit('add-category')">
        添加第一个分类
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  categories: {
    type: Array,
    required: true,
    default: () => []
  },
  selectedCategory: {
    type: String,
    default: null
  },
  materialCounts: {
    type: Object,
    default: () => ({ all: 0 })
  }
})

const emit = defineEmits(['select-category', 'add-category', 'delete-category'])

const hasUncategorized = computed(() => {
  return (props.materialCounts.uncategorized || 0) > 0
})

const handleDelete = (category) => {
  if (!category || !category.id) return
  emit('delete-category', category.id)
}
</script>

<style scoped>
.category-list {
  min-width: 200px;
}

.category-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.category-header h3 {
  font-size: 16px;
  font-weight: 600;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 12px;
}

.category-items {
  list-style: none;
}

.category-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: var(--radius);
  cursor: pointer;
  transition: background-color 0.2s ease;
  margin-bottom: 4px;
  gap: 8px;
}

.category-item:hover {
  background: var(--background);
}

.category-item.active {
  background: var(--primary-color);
  color: white;
}

.category-item.active .category-count {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.category-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-count {
  font-size: 12px;
  padding: 2px 8px;
  background: var(--background);
  border-radius: 10px;
  color: var(--text-secondary);
  font-weight: 500;
  flex-shrink: 0;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: var(--text-secondary);
}

.empty-state p {
  margin-bottom: 12px;
}
</style>
