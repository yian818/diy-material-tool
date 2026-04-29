<template>
  <div class="modal-overlay" @click.self="$emit('cancel')">
    <div class="modal" style="max-width: 400px;">
      <div class="modal-header">
        <h2>📁 添加分类</h2>
        <button class="modal-close" @click="$emit('cancel')">&times;</button>
      </div>
      
      <div class="modal-body">
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">分类名称 *</label>
            <input 
              type="text"
              v-model="categoryName"
              class="form-input"
              placeholder="请输入分类名称"
              autofocus
            />
          </div>
          
          <div v-if="categories.length > 0" class="existing-categories">
            <p class="hint">已有分类：</p>
            <div class="category-tags">
              <span v-for="category in categories" :key="category.id" class="tag tag-primary">
                {{ category.name }}
              </span>
            </div>
          </div>
        </form>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" @click="$emit('cancel')">
          取消
        </button>
        <button type="button" class="btn btn-primary" @click="handleSubmit">
          添加分类
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  categories: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['save', 'cancel'])

const categoryName = ref('')

const handleSubmit = () => {
  if (!categoryName.value.trim()) {
    alert('请输入分类名称')
    return
  }
  emit('save', categoryName.value.trim())
  categoryName.value = ''
}
</script>

<style scoped>
.existing-categories {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.hint {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
