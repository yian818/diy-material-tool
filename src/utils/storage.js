export const STORAGE_KEYS = {
  CATEGORIES: 'diy_categories',
  MATERIALS: 'diy_materials',
  USAGE_RECORDS: 'diy_usage_records',
  VERSION: 'diy_data_version'
}

export const CURRENT_VERSION = '1.0.0'

export const StorageError = class extends Error {
  constructor(message, originalError = null) {
    super(message)
    this.name = 'StorageError'
    this.originalError = originalError
  }
}

export const DataValidationError = class extends Error {
  constructor(message, field = null) {
    super(message)
    this.name = 'DataValidationError'
    this.field = field
  }
}

export const DuplicateError = class extends Error {
  constructor(message, duplicateItem = null) {
    super(message)
    this.name = 'DuplicateError'
    this.duplicateItem = duplicateItem
  }
}

const validateCategory = (category) => {
  if (!category || typeof category !== 'object') {
    throw new DataValidationError('分类数据格式无效')
  }
  if (!category.id || typeof category.id !== 'string') {
    throw new DataValidationError('分类ID无效', 'id')
  }
  if (!category.name || typeof category.name !== 'string' || !category.name.trim()) {
    throw new DataValidationError('分类名称不能为空', 'name')
  }
  return true
}

const validateMaterial = (material) => {
  if (!material || typeof material !== 'object') {
    throw new DataValidationError('材料数据格式无效')
  }
  if (!material.id || typeof material.id !== 'string') {
    throw new DataValidationError('材料ID无效', 'id')
  }
  if (!material.name || typeof material.name !== 'string' || !material.name.trim()) {
    throw new DataValidationError('材料名称不能为空', 'name')
  }
  if (typeof material.initialQuantity !== 'number' || material.initialQuantity < 0) {
    throw new DataValidationError('初始数量必须是非负数', 'initialQuantity')
  }
  if (typeof material.currentQuantity !== 'number' || material.currentQuantity < 0) {
    throw new DataValidationError('当前数量必须是非负数', 'currentQuantity')
  }
  return true
}

const validateUsageRecord = (record) => {
  if (!record || typeof record !== 'object') {
    throw new DataValidationError('使用记录数据格式无效')
  }
  if (!record.id || typeof record.id !== 'string') {
    throw new DataValidationError('记录ID无效', 'id')
  }
  if (!record.materialId || typeof record.materialId !== 'string') {
    throw new DataValidationError('材料ID无效', 'materialId')
  }
  if (typeof record.quantityChange !== 'number') {
    throw new DataValidationError('数量变更必须是数字', 'quantityChange')
  }
  return true
}

export const migrateData = (version, data) => {
  if (!version || version === CURRENT_VERSION) {
    return data
  }
  
  let { categories = [], materials = [], usageRecords = [] } = data
  
  console.log(`[Migration] 正在从版本 ${version} 迁移到 ${CURRENT_VERSION}`)
  
  if (!version || version < '1.0.0') {
    materials = materials.map(m => ({
      ...m,
      categoryId: m.categoryId || ''
    }))
    
    usageRecords = usageRecords.map(r => ({
      ...r,
      note: r.note || (r.quantityChange > 0 ? '入库' : '使用')
    }))
  }
  
  return { categories, materials, usageRecords }
}

export const storage = {
  get(key, defaultValue = null) {
    try {
      if (typeof key !== 'string' || !key.trim()) {
        throw new StorageError('存储键名无效')
      }
      
      const item = localStorage.getItem(key)
      if (item === null) {
        return defaultValue
      }
      
      const parsed = JSON.parse(item)
      return parsed
    } catch (error) {
      if (error instanceof StorageError || error instanceof DataValidationError) {
        console.error(`[Storage Error] ${error.message}`, error)
      } else {
        console.error(`[Storage Error] 读取 ${key} 失败:`, error)
      }
      return defaultValue
    }
  },

  set(key, value) {
    try {
      if (typeof key !== 'string' || !key.trim()) {
        throw new StorageError('存储键名无效')
      }
      
      if (value === undefined) {
        throw new StorageError('不能存储undefined值')
      }
      
      const serialized = JSON.stringify(value)
      localStorage.setItem(key, serialized)
      
      console.log(`[Storage] 已保存 ${key}`)
      return true
    } catch (error) {
      if (error instanceof StorageError) {
        console.error(`[Storage Error] ${error.message}`)
      } else if (error.name === 'QuotaExceededError') {
        console.error('[Storage Error] 存储空间已满')
        throw new StorageError('本地存储空间已满，请清理一些数据')
      } else {
        console.error(`[Storage Error] 写入 ${key} 失败:`, error)
      }
      return false
    }
  },

  remove(key) {
    try {
      if (typeof key !== 'string' || !key.trim()) {
        throw new StorageError('存储键名无效')
      }
      localStorage.removeItem(key)
      console.log(`[Storage] 已移除 ${key}`)
      return true
    } catch (error) {
      console.error(`[Storage Error] 移除 ${key} 失败:`, error)
      return false
    }
  },

  clear() {
    try {
      const keys = Object.values(STORAGE_KEYS)
      keys.forEach(key => {
        localStorage.removeItem(key)
      })
      console.log('[Storage] 已清空所有应用数据')
      return true
    } catch (error) {
      console.error('[Storage Error] 清空数据失败:', error)
      return false
    }
  },

  getVersion() {
    return this.get(STORAGE_KEYS.VERSION, null)
  },

  setVersion(version) {
    return this.set(STORAGE_KEYS.VERSION, version)
  },

  getCategories() {
    const data = this.get(STORAGE_KEYS.CATEGORIES, [])
    if (!Array.isArray(data)) {
      console.warn('[Storage] 分类数据格式错误，已重置为空数组')
      return []
    }
    return data.filter(cat => {
      try {
        validateCategory(cat)
        return true
      } catch {
        return false
      }
    })
  },

  setCategories(categories) {
    if (!Array.isArray(categories)) {
      console.error('[Storage] 分类数据必须是数组')
      return false
    }
    
    try {
      categories.forEach(validateCategory)
    } catch (error) {
      console.error('[Storage] 分类数据验证失败:', error)
      return false
    }
    
    return this.set(STORAGE_KEYS.CATEGORIES, categories)
  },

  getMaterials() {
    const data = this.get(STORAGE_KEYS.MATERIALS, [])
    if (!Array.isArray(data)) {
      console.warn('[Storage] 材料数据格式错误，已重置为空数组')
      return []
    }
    return data.filter(mat => {
      try {
        validateMaterial(mat)
        return true
      } catch {
        return false
      }
    })
  },

  setMaterials(materials) {
    if (!Array.isArray(materials)) {
      console.error('[Storage] 材料数据必须是数组')
      return false
    }
    
    try {
      materials.forEach(validateMaterial)
    } catch (error) {
      console.error('[Storage] 材料数据验证失败:', error)
      return false
    }
    
    return this.set(STORAGE_KEYS.MATERIALS, materials)
  },

  getUsageRecords() {
    const data = this.get(STORAGE_KEYS.USAGE_RECORDS, [])
    if (!Array.isArray(data)) {
      console.warn('[Storage] 使用记录数据格式错误，已重置为空数组')
      return []
    }
    return data.filter(record => {
      try {
        validateUsageRecord(record)
        return true
      } catch {
        return false
      }
    })
  },

  setUsageRecords(records) {
    if (!Array.isArray(records)) {
      console.error('[Storage] 使用记录数据必须是数组')
      return false
    }
    
    try {
      records.forEach(validateUsageRecord)
    } catch (error) {
      console.error('[Storage] 使用记录数据验证失败:', error)
      return false
    }
    
    return this.set(STORAGE_KEYS.USAGE_RECORDS, records)
  }
}

export const createMaterialIndex = (materials) => {
  const byId = new Map()
  const byName = new Map()
  
  materials.forEach(m => {
    byId.set(m.id, m)
    
    const normalizedName = m.name.trim().toLowerCase()
    if (!byName.has(normalizedName)) {
      byName.set(normalizedName, [])
    }
    byName.get(normalizedName).push(m)
  })
  
  return {
    byId,
    byName,
    
    getById(id) {
      return byId.get(id) || null
    },
    
    getByName(name, exactMatch = true) {
      if (exactMatch) {
        return byName.get(name.trim().toLowerCase()) || []
      }
      const normalizedName = name.trim().toLowerCase()
      const results = []
      for (const [key, materials] of byName) {
        if (key.includes(normalizedName)) {
          results.push(...materials)
        }
      }
      return results
    },
    
    checkDuplicate(name, excludeId = null) {
      const normalizedName = name.trim().toLowerCase()
      const matches = byName.get(normalizedName) || []
      
      if (excludeId) {
        return matches.filter(m => m.id !== excludeId).length > 0
      }
      return matches.length > 0
    }
  }
}

export const generateId = () => {
  return Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9)
}

export const formatDate = (timestamp) => {
  if (!timestamp || isNaN(new Date(timestamp).getTime())) {
    return '无效日期'
  }
  
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

export const safeNumber = (value, defaultValue = 0) => {
  const num = Number(value)
  if (isNaN(num) || !isFinite(num)) {
    return defaultValue
  }
  return Math.floor(num)
}

export const isEmpty = (value) => {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.keys(value).length === 0
  return false
}
