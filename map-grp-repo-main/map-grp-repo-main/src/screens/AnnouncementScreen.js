import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  TextInput,
  Alert,
  Modal
} from 'react-native';
import { Card, Divider } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const AnnouncementsScreen = ({ navigation }) => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    message: '',
    author: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const { user, isAdmin, logout } = useAuth();

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchAnnouncements();
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    // Set author to current user's name when modal opens
    if (modalVisible && user) {
      setNewAnnouncement(prev => ({
        ...prev,
        author: user.name || user.username
      }));
    }
  }, [modalVisible, user]);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .get();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Fetched announcements:', data); // Debug log
      setAnnouncements(data || []);
    } catch (error) {
      console.error('Error fetching announcements:', error);
      Alert.alert('Error', 'Failed to load announcements');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnnouncements();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const handleChange = (field, value) => {
    setNewAnnouncement({
      ...newAnnouncement,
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
    
    if (!newAnnouncement.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!newAnnouncement.message.trim()) {
      newErrors.message = 'Message is required';
    }
    
    if (!newAnnouncement.author.trim()) {
      newErrors.author = 'Author is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    try {
      setSubmitting(true);
      
      const newAnnouncementData = {
        ...newAnnouncement,
        created_at: new Date().toISOString(),
      };
      
      const { data, error } = await supabase
        .from('announcements')
        .insert([newAnnouncementData])
        .select();

      if (error) throw error;

      // Update the local state immediately
      setAnnouncements(prevAnnouncements => [data[0], ...prevAnnouncements]);
      
      setModalVisible(false);
      setNewAnnouncement({
        title: '',
        message: '',
        author: ''
      });
      
      Alert.alert('Success', 'Announcement posted successfully!');
      
      // Refresh the data to ensure consistency
      await fetchAnnouncements();
    } catch (error) {
      console.error('Error posting announcement:', error);
      Alert.alert('Error', 'Failed to post announcement. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout }
      ]
    );
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={styles.userInfo}>
        <View style={styles.roleContainer}>
          <Ionicons 
            name={isAdmin() ? 'shield-checkmark' : 'people'} 
            size={16} 
            color={COLORS.primary} 
          />
          <Text style={styles.roleText}>
            {isAdmin() ? 'Admin' : 'Coach'} - {user?.name || user?.username}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      
      {!isAdmin() && (
        <View style={styles.coachNotice}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.info} />
          <Text style={styles.coachNoticeText}>
            You can view announcements. Only admins can post new ones.
          </Text>
        </View>
      )}
    </View>
  );

  const renderAnnouncementItem = ({ item }) => (
    <Card containerStyle={styles.card}>
      <Text style={styles.announcementTitle}>{item.title}</Text>
      <Divider style={styles.divider} />
      <Text style={styles.announcementMessage}>{item.message}</Text>
      <View style={styles.announcementFooter}>
        <Text style={styles.authorText}>Posted by: {item.author}</Text>
        <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
      </View>
    </Card>
  );

  useEffect(() => {
    console.log('Current announcements:', announcements);
  }, [announcements]);

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={announcements}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderAnnouncementItem}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No announcements yet</Text>
            </View>
          }
        />
      )}

      {isAdmin() && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </TouchableOpacity>
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Post New Announcement</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                value={newAnnouncement.title}
                onChangeText={(text) => handleChange('title', text)}
                placeholder="Enter announcement title"
                placeholderTextColor={COLORS.textLight}
              />
              {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Message *</Text>
              <TextInput
                style={[styles.input, styles.textArea, errors.message && styles.inputError]}
                value={newAnnouncement.message}
                onChangeText={(text) => handleChange('message', text)}
                placeholder="Enter announcement message"
                placeholderTextColor={COLORS.textLight}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
              {errors.message && <Text style={styles.errorText}>{errors.message}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Author *</Text>
              <TextInput
                style={[styles.input, errors.author && styles.inputError]}
                value={newAnnouncement.author}
                onChangeText={(text) => handleChange('author', text)}
                placeholder="Enter your name"
                placeholderTextColor={COLORS.textLight}
              />
              {errors.author && <Text style={styles.errorText}>{errors.author}</Text>}
            </View>

            <TouchableOpacity
              style={styles.button}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.background} />
              ) : (
                <Text style={styles.buttonText}>Post Announcement</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContainer: {
    padding: SIZES.small,
  },
  card: {
    borderRadius: SIZES.base,
    marginBottom: SIZES.medium,
    padding: SIZES.medium,
    ...SHADOWS.small,
    borderColor: COLORS.border,
  },
  announcementTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.small,
  },
  divider: {
    backgroundColor: COLORS.border,
    marginVertical: SIZES.small,
  },
  announcementMessage: {
    fontSize: SIZES.font,
    color: COLORS.text,
    lineHeight: 22,
    marginBottom: SIZES.medium,
  },
  announcementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorText: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
    fontStyle: 'italic',
  },
  dateText: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.large,
  },
  emptyText: {
    fontSize: SIZES.medium,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    right: 20,
    bottom: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    elevation: 8,
    ...SHADOWS.medium,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: COLORS.background,
    borderRadius: SIZES.base,
    padding: SIZES.medium,
    ...SHADOWS.medium,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.medium,
  },
  modalTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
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
    marginTop: SIZES.small,
    ...SHADOWS.small,
  },
  buttonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: SIZES.medium,
  },
  headerContainer: {
    padding: SIZES.medium,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  userInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.small,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.base,
  },
  roleText: {
    fontSize: SIZES.font,
    color: COLORS.text,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.base,
    padding: SIZES.base,
    borderRadius: SIZES.base,
    backgroundColor: COLORS.error + '10',
  },
  logoutText: {
    fontSize: SIZES.small,
    color: COLORS.error,
    fontWeight: '500',
  },
  coachNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.small,
    backgroundColor: COLORS.info + '20',
    borderRadius: SIZES.base,
    gap: SIZES.base,
  },
  coachNoticeText: {
    fontSize: SIZES.small,
    color: COLORS.info,
    flex: 1,
  },
});

export default AnnouncementsScreen;
