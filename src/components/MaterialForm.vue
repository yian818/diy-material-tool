<template>
  <div class="modal-overlay" @click.self="emit('cancel')">
    <div class="modal">
      <div class="modal-header">
        <h2>{{ isEdit ? '✏️ 编辑材料' : '➕ 添加材料' }}</h2>
        <button class="modal-close" @click="emit('cancel')">&times;</button>
      </div>
      
      <div class="modal-body">
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">材料名称 *</label>
            <input 
              type="text"
              v-model="form.name"
              class="form-input"
              :class="{ 'input-error': errors.name }"
              placeholder="请输入材料名称"
              @input="clearError('name')"
              @blur="validateName"
            />
            <p v-if="errors.name" class="error-message">{{ errors.name }}</p>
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
                @click="emit('add-category')"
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
                  :class="{ 'input-error': errors.initialQuantity }"
                  placeholder="请输入初始数量"
                  :min="0"
                  @input="clearError('initialQuantity')"
                  @blur="validateInitialQuantity"
                />
                <p v-if="errors.initialQuantity" class="error-message">{{ errors.initialQuantity }}</p>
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
              maxlength="200"
            ></textarea>
            <p class="char-count">{{ form.description.length }}/200</p>
          </div>
        </form>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" @click="emit('cancel')">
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
import { ref, computed, reactive, watch } from 'vue'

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

const emit = defineEmits(['save', 'cancel', 'add-category', 'error'])

const isEdit = computed(() => !!props.material)

const errors = reactive({
  name: '',
  initialQuantity: ''
})

const form = ref({
  name: '',
  categoryId: '',
  initialQuantity: 0,
  currentQuantity: 0,
  unit: '',
  description: ''
})

const clearError = (field) => {
  if (errors[field]) {
    errors[field] = ''
  }
}

const validateName = () => {
  if (!form.value.name || !form.value.name.trim()) {
    errors.name = '请输入材料名称'
    return false
  }
  if (form.value.name.trim().length > 50) {
    errors.name = '材料名称不能超过50个字符'
    return false
  }
  errors.name = ''
  return true
}

const validateInitialQuantity = () => {
  const value = form.value.initialQuantity
  if (value === undefined || value === null || isNaN(value)) {
    errors.initialQuantity = '请输入有效的数量'
    return false
  }
  if (value < 0) {
    errors.initialQuantity = '初始数量不能为负数'
    return false
  }
  if (value > 999999999) {
    errors.initialQuantity = '数量过大'
    return false
  }
  errors.initialQuantity = ''
  return true
}

const validateForm = () => {
  const nameValid = validateName()
  const quantityValid = validateInitialQuantity()
  return nameValid && quantityValid
}

watch(() => props.material, (material) => {
  if (material) {
    form.value = {
      name: material.name || '',
      categoryId: material.categoryId || '',
      initialQuantity: material.initialQuantity ?? 0,
      currentQuantity: material.currentQuantity ?? 0,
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
  
  Object.keys(errors).forEach(key => {
    errors[key] = ''
  })
}, { immediate: true })

const handleSubmit = () => {
  if (!validateForm()) {
    return
  }
  
  const data = {
    name: form.value.name.trim(),
    categoryId: form.value.categoryId,
    initialQuantity: Number(form.value.initialQuantity) || 0,
    currentQuantity: isEdit.value ? form.value.currentQuantity : Number(form.value.initialQuantity) || 0,
    unit: form.value.unit.trim() || '个',
    description: form.value.description.trim()
  }
  
  emit('save', data)
}
</script>

<style scoped>
.input-error {
  border-color: var(--danger-color) !important;
}

.error-message {
  color: var(--danger-color);
  font-size: 12px;
  margin-top: 4px;
}

.char-count {
  text-align: right;
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}
</style>
