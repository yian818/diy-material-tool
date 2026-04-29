<template>
  <div class="modal-overlay" @click.self="$emit('cancel')">
    <div class="modal">
      <div class="modal-header">
        <h2>{{ isEdit ? '✏️ 编辑材料' : '➕ 添加材料' }}</h2>
        <button class="modal-close" @click="$emit('cancel')">&times;</button>
      </div>
      
      <div class="modal-body">
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">材料名称 *</label>
            <input 
              type="text"
              v-model="form.name"
              class="form-input"
              placeholder="请输入材料名称"
              required
            />
          </div>
          
          <div class="row">
            <div class="col">
              <div class="form-group">
                <label class="form-label">分类</label>
                <select v-model="form.categoryId" class="form-select">
                  <option value="">请选择分类</option>
                  <option v-for="category in categories" :key="category.id" :value="category.id">
                    {{ category.name }}
                  </option>
                </select>
              </div>
            </div>
            <div class="col">
              <button 
                type="button"
                class="btn btn-sm btn-outline"
                style="margin-top: 28px;"
                @click="$emit('add-category')"
              >
                ➕ 添加分类
              </button>
            </div>
          </div>
          
          <div class="row">
            <div class="col">
              <div class="form-group">
                <label class="form-label">初始数量 *</label>
                <input 
                  type="number"
                  v-model.number="form.initialQuantity"
                  class="form-input"
                  placeholder="请输入初始数量"
                  :min="0"
                  required
                />
              </div>
            </div>
            <div class="col">
              <div class="form-group">
                <label class="form-label">单位</label>
                <input 
                  type="text"
                  v-model="form.unit"
                  class="form-input"
                  placeholder="如：个、件、米、克"
                />
              </div>
            </div>
          </div>
          
          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea 
              v-model="form.description"
              class="form-textarea"
              placeholder="可选，输入材料的描述信息"
            ></textarea>
          </div>
        </form>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" @click="$emit('cancel')">
          取消
        </button>
        <button type="button" class="btn btn-primary" @click="handleSubmit">
          {{ isEdit ? '保存修改' : '添加材料' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  material: {
    type: Object,
    default: null
  },
  categories: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['save', 'cancel', 'add-category'])

const isEdit = computed(() => !!props.material)

const form = ref({
  name: '',
  categoryId: '',
  initialQuantity: 0,
  currentQuantity: 0,
  unit: '',
  description: ''
})

watch(() => props.material, (material) => {
  if (material) {
    form.value = {
      name: material.name || '',
      categoryId: material.categoryId || '',
      initialQuantity: material.initialQuantity || 0,
      currentQuantity: material.currentQuantity || 0,
      unit: material.unit || '',
      description: material.description || ''
    }
  } else {
    form.value = {
      name: '',
      categoryId: '',
      initialQuantity: 0,
      currentQuantity: 0,
      unit: '',
      description: ''
    }
  }
}, { immediate: true })

const handleSubmit = () => {
  if (!form.value.name.trim()) {
    alert('请输入材料名称')
    return
  }
  if (form.value.initialQuantity < 0) {
    alert('初始数量不能为负数')
    return
  }
  
  const data = {
    name: form.value.name.trim(),
    categoryId: form.value.categoryId,
    initialQuantity: form.value.initialQuantity,
    currentQuantity: isEdit.value ? form.value.currentQuantity : form.value.initialQuantity,
    unit: form.value.unit.trim() || '个',
    description: form.value.description.trim()
  }
  
  emit('save', data)
}
</script>
