import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Alert,
  ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { supabase } from '../config/supabase';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const TeamRegistrationScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    name: '',
    category: 'Senior Men', // Default category
    coach_name: '',
    coach_contact: '',
    manager_name: '',
    manager_contact: '',
    home_venue: '',
    team_colors: '',
    additional_info: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const categories = [
    'Senior Men', 
    'Senior Women', 
    'Junior Men', 
    'Junior Women', 
    'Boys U18', 
    'Girls U18', 
    'Boys U16', 
    'Girls U16', 
    'Boys U14', 
    'Girls U14'
  ];
  
  // Make sure the default category is valid
  useEffect(() => {
    // Log available categories for debugging
    console.log('Available categories:', categories);
  }, []);

  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value
    });
    
    // Clear error when user types
    if (errors[field]) {
      setErrors({
        ...errors,
        [field]: null
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Team name is required';
    }
    
    if (!formData.coach_name.trim()) {
      newErrors.coach_name = 'Coach name is required';
    }
    
    if (!formData.coach_contact.trim()) {
      newErrors.coach_contact = 'Coach contact is required';
    } else if (!/^\+?[0-9\s-]{8,15}$/.test(formData.coach_contact.trim())) {
      newErrors.coach_contact = 'Please enter a valid phone number';
    }
    
    if (!formData.manager_name.trim()) {
      newErrors.manager_name = 'Manager name is required';
    }
    
    if (!formData.manager_contact.trim()) {
      newErrors.manager_contact = 'Manager contact is required';
    } else if (!/^\+?[0-9\s-]{8,15}$/.test(formData.manager_contact.trim())) {
      newErrors.manager_contact = 'Please enter a valid phone number';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('teams')
        .insert([
          { 
            ...formData,
            created_at: new Date().toISOString(),
            player_count: 0
          }
        ])
        .select();
      
      if (error) throw error;
      
      Alert.alert(
        'Success',
        'Team registered successfully!',
        [
          { 
            text: 'OK', 
            onPress: () => {
              if (data && data.length > 0) {
                navigation.navigate('TeamDetails', { teamId: data[0].id });
              } else {
                navigation.goBack();
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error registering team:', error);
      Alert.alert('Error', 'Failed to register team. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.formContainer}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Register New Team</Text>
          <View style={{width: 24}} /> {/* Empty view for balance */}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Team Name *</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={formData.name}
            onChangeText={(text) => handleChange('name', text)}
            placeholder="Enter team name"
            placeholderTextColor={COLORS.textLight}
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category *</Text>
          <TouchableOpacity 
            style={[styles.categorySelector, errors.category && styles.inputError]}
            onPress={() => {
              Alert.alert(
                'Select Category',
                'Choose a team category from the following options:\n\n' + categories.join('\n'),
                [
                  ...categories.map(category => ({
                    text: category,
                    onPress: () => handleChange('category', category)
                  })),
                  { text: 'Cancel', style: 'cancel' }
                ]
              );
            }}
          >
            <View style={styles.categoryContent}>
              <Text style={styles.selectedCategoryLabel}>Selected: </Text>
              <Text style={styles.selectedCategory}>{formData.category}</Text>
            </View>
            <View style={styles.dropdownIcon}>
              <Ionicons name="chevron-down" size={20} color={COLORS.primary} />
              <Text style={styles.dropdownText}>Tap to change</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.helperText}>Tap to select team category</Text>
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Coach Name *</Text>
          <TextInput
            style={[styles.input, errors.coach_name && styles.inputError]}
            value={formData.coach_name}
            onChangeText={(text) => handleChange('coach_name', text)}
            placeholder="Enter coach name"
            placeholderTextColor={COLORS.textLight}
          />
          {errors.coach_name && <Text style={styles.errorText}>{errors.coach_name}</Text>}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Coach Contact *</Text>
          <TextInput
            style={[styles.input, errors.coach_contact && styles.inputError]}
            value={formData.coach_contact}
            onChangeText={(text) => handleChange('coach_contact', text)}
            placeholder="Enter coach phone number"
            placeholderTextColor={COLORS.textLight}
            keyboardType="phone-pad"
          />
          {errors.coach_contact && <Text style={styles.errorText}>{errors.coach_contact}</Text>}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Manager Name *</Text>
          <TextInput
            style={[styles.input, errors.manager_name && styles.inputError]}
            value={formData.manager_name}
            onChangeText={(text) => handleChange('manager_name', text)}
            placeholder="Enter manager name"
            placeholderTextColor={COLORS.textLight}
          />
          {errors.manager_name && <Text style={styles.errorText}>{errors.manager_name}</Text>}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Manager Contact *</Text>
          <TextInput
            style={[styles.input, errors.manager_contact && styles.inputError]}
            value={formData.manager_contact}
            onChangeText={(text) => handleChange('manager_contact', text)}
            placeholder="Enter manager phone number"
            placeholderTextColor={COLORS.textLight}
            keyboardType="phone-pad"
          />
          {errors.manager_contact && <Text style={styles.errorText}>{errors.manager_contact}</Text>}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Home Venue</Text>
          <TextInput
            style={styles.input}
            value={formData.home_venue}
            onChangeText={(text) => handleChange('home_venue', text)}
            placeholder="Enter home venue"
            placeholderTextColor={COLORS.textLight}
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Team Colors</Text>
          <TextInput
            style={styles.input}
            value={formData.team_colors}
            onChangeText={(text) => handleChange('team_colors', text)}
            placeholder="Enter team colors (e.g., Blue/White)"
            placeholderTextColor={COLORS.textLight}
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Additional Information</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.additional_info}
            onChangeText={(text) => handleChange('additional_info', text)}
            placeholder="Enter any additional information"
            placeholderTextColor={COLORS.textLight}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
        
        <TouchableOpacity
          style={styles.button}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.background} />
          ) : (
            <Text style={styles.buttonText}>Register Team</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  formContainer: {
    padding: SIZES.medium,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SIZES.medium,
  },
  backButton: {
    padding: SIZES.base,
    borderRadius: SIZES.base,
    backgroundColor: COLORS.background,
    ...SHADOWS.small,
  },
  title: {
    fontSize: SIZES.extraLarge,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    flex: 1,
  },
  inputGroup: {
    marginBottom: SIZES.medium,
  },
  label: {
    fontSize: SIZES.font,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.base,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.base,
    padding: SIZES.medium,
    fontSize: SIZES.font,
    color: COLORS.text,
  },
  categorySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: SIZES.base,
    paddingHorizontal: SIZES.medium,
    paddingVertical: SIZES.base,
    backgroundColor: COLORS.background,
    minHeight: 60,
  },
  categoryContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedCategoryLabel: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginRight: 5,
  },
  dropdownIcon: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: SIZES.small,
    color: COLORS.primary,
    marginTop: 2,
  },
  selectedCategory: {
    fontSize: SIZES.font,
    color: COLORS.text,
    paddingVertical: SIZES.medium,
    fontWeight: '500',
  },
  categoryValue: {
    fontSize: SIZES.font,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  helperText: {
    fontSize: SIZES.small,
    color: COLORS.primary,
    marginTop: 5,
    marginLeft: 5,
  },
  textArea: {
    minHeight: 100,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    color: COLORS.error,
    fontSize: SIZES.small,
    marginTop: SIZES.base / 2,
  },
  button: {
    backgroundColor: COLORS.primary,
    padding: SIZES.medium,
    borderRadius: SIZES.base,
    alignItems: 'center',
    marginTop: SIZES.medium,
    ...SHADOWS.small,
  },
  buttonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: SIZES.medium,
  },
});

export default TeamRegistrationScreen;
