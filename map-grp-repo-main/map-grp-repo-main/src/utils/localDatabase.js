import AsyncStorage from '@react-native-async-storage/async-storage';

// Generate a unique ID for new records
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// Format date to ISO string
const formatDate = (date) => {
  if (!date) return null;
  if (typeof date === 'string') return date;
  return date.toISOString();
};

// Local database implementation using AsyncStorage
const localDatabase = {
  // Initialize database with default data
  async initialize() {
    try {
      // Check if database is already initialized
      const initialized = await AsyncStorage.getItem('db_initialized');
      
      if (!initialized) {
        // Create empty collections
        await AsyncStorage.setItem('teams', JSON.stringify([]));
        await AsyncStorage.setItem('players', JSON.stringify([]));
        await AsyncStorage.setItem('events', JSON.stringify([]));
        await AsyncStorage.setItem('event_registrations', JSON.stringify([]));
        await AsyncStorage.setItem('announcements', JSON.stringify([]));
        await AsyncStorage.setItem('users', JSON.stringify([]));
        
        // Mark as initialized
        await AsyncStorage.setItem('db_initialized', 'true');
        console.log('Local database collections initialized');
      }

      // Always check and ensure admin user exists
      const usersData = await AsyncStorage.getItem('users');
      const users = JSON.parse(usersData) || [];
      
      const adminExists = users.find(u => u.username === 'admin' && u.role === 'admin');
      
      if (!adminExists) {
        // Create default admin user
        const defaultAdmin = {
          id: 'admin_default',
          username: 'admin',
          password: '12345', // In real app, this would be hashed
          role: 'admin',
          email: 'admin@namibiahockey.com',
          name: 'System Administrator',
          created_at: new Date().toISOString()
        };
        
        users.push(defaultAdmin);
        await AsyncStorage.setItem('users', JSON.stringify(users));
        console.log('Default admin user created');
      } else {
        console.log('Admin user already exists');
      }
      
      // Debug: Log all users
      console.log('All users in database:', users.map(u => ({ username: u.username, role: u.role })));
      
    } catch (error) {
      console.error('Error initializing database:', error);
    }
  },

  // Get all items from a collection
  async getAll(collection) {
    try {
      const data = await AsyncStorage.getItem(collection);
      return { data: JSON.parse(data) || [], error: null };
    } catch (error) {
      console.error(`Error getting ${collection}:`, error);
      return { data: [], error };
    }
  },

  // Get a single item by ID
  async getById(collection, id) {
    try {
      const data = await AsyncStorage.getItem(collection);
      const items = JSON.parse(data) || [];
      const item = items.find(item => item.id === id);
      return { data: item || null, error: null };
    } catch (error) {
      console.error(`Error getting ${collection} by ID:`, error);
      return { data: null, error };
    }
  },

  // Get items by a field value
  async getByField(collection, field, value) {
    try {
      const data = await AsyncStorage.getItem(collection);
      const items = JSON.parse(data) || [];
      const filteredItems = items.filter(item => item[field] === value);
      return { data: filteredItems, error: null };
    } catch (error) {
      console.error(`Error getting ${collection} by field:`, error);
      return { data: [], error };
    }
  },

  // Create a new item
  async create(collection, item) {
    try {
      const data = await AsyncStorage.getItem(collection);
      const items = JSON.parse(data) || [];
      
      // Add ID and created_at if not provided
      const newItem = {
        ...item,
        id: item.id || generateId(),
        created_at: item.created_at || new Date().toISOString()
      };
      
      // Format dates if present
      if (newItem.date_of_birth) {
        newItem.date_of_birth = formatDate(newItem.date_of_birth);
      }
      if (newItem.event_date) {
        newItem.event_date = formatDate(newItem.event_date);
      }
      if (newItem.registration_deadline) {
        newItem.registration_deadline = formatDate(newItem.registration_deadline);
      }
      
      // Add to collection
      items.push(newItem);
      await AsyncStorage.setItem(collection, JSON.stringify(items));
      
      return { data: newItem, error: null };
    } catch (error) {
      console.error(`Error creating ${collection}:`, error);
      return { data: null, error };
    }
  },

  // Update an item
  async update(collection, id, updates) {
    try {
      const data = await AsyncStorage.getItem(collection);
      const items = JSON.parse(data) || [];
      
      // Find item index
      const index = items.findIndex(item => item.id === id);
      if (index === -1) {
        return { data: null, error: new Error('Item not found') };
      }
      
      // Update item
      const updatedItem = { ...items[index], ...updates };
      items[index] = updatedItem;
      
      await AsyncStorage.setItem(collection, JSON.stringify(items));
      return { data: updatedItem, error: null };
    } catch (error) {
      console.error(`Error updating ${collection}:`, error);
      return { data: null, error };
    }
  },

  // Delete an item
  async delete(collection, id) {
    try {
      const data = await AsyncStorage.getItem(collection);
      const items = JSON.parse(data) || [];
      
      // Filter out the item to delete
      const newItems = items.filter(item => item.id !== id);
      await AsyncStorage.setItem(collection, JSON.stringify(newItems));
      
      return { data: { id }, error: null };
    } catch (error) {
      console.error(`Error deleting ${collection}:`, error);
      return { data: null, error };
    }
  },

  // Clear all data (for testing)
  async clearAll() {
    try {
      await AsyncStorage.clear();
      console.log('Database cleared');
      return { error: null };
    } catch (error) {
      console.error('Error clearing database:', error);
      return { error };
    }
  },

  // Force reinitialize database (for debugging)
  async forceReinitialize() {
    try {
      await AsyncStorage.clear();
      console.log('Database cleared for reinitialization');
      await this.initialize();
      console.log('Database reinitialized');
      return { error: null };
    } catch (error) {
      console.error('Error reinitializing database:', error);
      return { error };
    }
  },

  // Authentication methods
  async authenticateUser(username, password, role) {
    try {
      const data = await AsyncStorage.getItem('users');
      const users = JSON.parse(data) || [];
      
      console.log('Login attempt:', { username, password, role });
      console.log('Available users:', users.map(u => ({ 
        username: u.username, 
        role: u.role,
        passwordMatch: u.password === password 
      })));
      
      const user = users.find(u => 
        u.username === username && 
        u.password === password && 
        u.role === role
      );
      
      if (user) {
        console.log('Login successful for:', user.username);
        // Remove password from returned user object
        const { password: _, ...safeUser } = user;
        return { data: safeUser, error: null };
      }
      
      console.log('Login failed: Invalid credentials');
      return { data: null, error: new Error('Invalid credentials') };
    } catch (error) {
      console.error('Error authenticating user:', error);
      return { data: null, error };
    }
  },

  async createUser(userData) {
    try {
      const data = await AsyncStorage.getItem('users');
      const users = JSON.parse(data) || [];
      
      // Check if username already exists
      const existingUser = users.find(u => u.username === userData.username);
      if (existingUser) {
        return { data: null, error: new Error('Username already exists') };
      }
      
      // Check if email already exists
      const existingEmail = users.find(u => u.email === userData.email);
      if (existingEmail) {
        return { data: null, error: new Error('Email already exists') };
      }
      
      const newUser = {
        ...userData,
        id: generateId(),
        created_at: new Date().toISOString()
      };
      
      users.push(newUser);
      await AsyncStorage.setItem('users', JSON.stringify(users));
      
      // Remove password from returned user object
      const { password: _, ...safeUser } = newUser;
      return { data: safeUser, error: null };
    } catch (error) {
      console.error('Error creating user:', error);
      return { data: null, error };
    }
  },

  async getCurrentUser() {
    try {
      const currentUser = await AsyncStorage.getItem('current_user');
      return currentUser ? JSON.parse(currentUser) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  },

  async setCurrentUser(user) {
    try {
      if (user) {
        await AsyncStorage.setItem('current_user', JSON.stringify(user));
      } else {
        await AsyncStorage.removeItem('current_user');
      }
      return { error: null };
    } catch (error) {
      console.error('Error setting current user:', error);
      return { error };
    }
  }
};

// Create a Supabase-like API for easier migration
export const db = {
  from: (collection) => ({
    select: (columns = '*') => ({
      get: async () => localDatabase.getAll(collection),
      eq: (field, value) => ({
        // Support for eq().single()
        single: async () => {
          const { data, error } = await localDatabase.getByField(collection, field, value);
          return { data: data && data.length > 0 ? data[0] : null, error };
        },
        // Support for eq().order()
        order: (column, { ascending = true } = {}) => ({
          get: async () => {
            const { data, error } = await localDatabase.getByField(collection, field, value);
            if (error) return { data: null, error };
            
            // Sort data
            const sortedData = [...data].sort((a, b) => {
              if (a[column] < b[column]) return ascending ? -1 : 1;
              if (a[column] > b[column]) return ascending ? 1 : -1;
              return 0;
            });
            
            return { data: sortedData, error: null };
          }
        }),
        // Basic eq() function
        get: async () => localDatabase.getByField(collection, field, value)
      }),
      single: async () => {
        const { data, error } = await localDatabase.getAll(collection);
        return { data: data && data.length > 0 ? data[0] : null, error };
      },
      order: (column, { ascending = true } = {}) => ({
        limit: async (limit) => {
          const { data, error } = await localDatabase.getAll(collection);
          if (error) return { data: null, error };
          
          // Sort data
          const sortedData = [...data].sort((a, b) => {
            if (a[column] < b[column]) return ascending ? -1 : 1;
            if (a[column] > b[column]) return ascending ? 1 : -1;
            return 0;
          });
          
          // Apply limit
          return { data: sortedData.slice(0, limit), error: null };
        },
        eq: (field, value) => ({
          get: async () => {
            const { data, error } = await localDatabase.getByField(collection, field, value);
            if (error) return { data: null, error };
            
            // Sort data
            const sortedData = [...data].sort((a, b) => {
              if (a[column] < b[column]) return ascending ? -1 : 1;
              if (a[column] > b[column]) return ascending ? 1 : -1;
              return 0;
            });
            
            return { data: sortedData, error: null };
          }
        }),
        get: async () => {
          const { data, error } = await localDatabase.getAll(collection);
          if (error) return { data: null, error };
          
          // Sort data
          const sortedData = [...data].sort((a, b) => {
            if (a[column] < b[column]) return ascending ? -1 : 1;
            if (a[column] > b[column]) return ascending ? 1 : -1;
            return 0;
          });
          
          return { data: sortedData, error: null };
        }
      })
    }),
    insert: (rows) => {
      // Return an object with a select method to support chaining
      return {
        select: async () => {
          // Handle both single object and array
          const itemsToInsert = Array.isArray(rows) ? rows : [rows];
          const results = [];
          let error = null;
          
          for (const item of itemsToInsert) {
            const { data, error: itemError } = await localDatabase.create(collection, item);
            if (itemError) {
              error = itemError;
              break;
            }
            if (data) results.push(data);
          }
          
          return { data: results, error };
        }
      };
    },
    update: (updates) => ({
      eq: async (field, value) => {
        // First get items matching the field
        const { data: items, error: findError } = await localDatabase.getByField(collection, field, value);
        if (findError) return { data: null, error: findError };
        
        // Update each item
        const updatedItems = [];
        let error = null;
        
        for (const item of items) {
          const { data, error: updateError } = await localDatabase.update(collection, item.id, updates);
          if (updateError) {
            error = updateError;
            break;
          }
          if (data) updatedItems.push(data);
        }
        
        return { data: updatedItems, error };
      }
    }),
    delete: () => ({
      eq: async (field, value) => {
        // First get items matching the field
        const { data: items, error: findError } = await localDatabase.getByField(collection, field, value);
        if (findError) return { data: null, error: findError };
        
        // Delete each item
        const deletedIds = [];
        let error = null;
        
        for (const item of items) {
          const { data, error: deleteError } = await localDatabase.delete(collection, item.id);
          if (deleteError) {
            error = deleteError;
            break;
          }
          if (data) deletedIds.push(data.id);
        }
        
        return { data: { ids: deletedIds }, error };
      }
    })
  }),
  
  // Initialize the database
  initialize: localDatabase.initialize,
  
  // Force reinitialize database (for debugging)
  forceReinitialize: localDatabase.forceReinitialize,
  
  // Authentication methods
  authenticateUser: localDatabase.authenticateUser,
  createUser: localDatabase.createUser,
  getCurrentUser: localDatabase.getCurrentUser,
  setCurrentUser: localDatabase.setCurrentUser,
  
  // Clear all data (for testing)
  clearAll: localDatabase.clearAll
};

// Initialize the database on import
db.initialize();
