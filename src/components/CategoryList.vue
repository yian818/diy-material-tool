<template>
  <div class="category-list">
    <div class="category-header">
      <h3>📁 分类</h3>
      <button class="btn btn-sm btn-outline" @click="$emit('add-category')">
        ➕ 添加
      </button>
    </div>
    
    <ul class="category-items">
      <li 
        class="category-item"
        :class="{ active: !selectedCategory }"
        @click="$emit('select-category', null)"
      >
        <span class="category-name">全部材料</span>
      </li>
      
      <li 
        v-for="category in categories" 
        :key="category.id"
        class="category-item"
        :class="{ active: selectedCategory === category.id }"
      >
        <span 
          class="category-name"
          @click="$emit('select-category', category.id)"
        >
          {{ category.name }}
        </span>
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
      <button class="btn btn-primary" @click="$emit('add-category')">
        添加第一个分类
      </button>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  categories: {
    type: Array,
    required: true
  },
  selectedCategory: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-category', 'add-category', 'delete-category'])

const handleDelete = (category) => {
  if (confirm(`确定要删除分类"${category.name}"吗？`)) {
    emit('delete-category', category.id)
  }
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
}

.category-item:hover {
  background: var(--background);
}

.category-item.active {
  background: var(--primary-color);
  color: white;
}

.category-name {
  flex: 1;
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
