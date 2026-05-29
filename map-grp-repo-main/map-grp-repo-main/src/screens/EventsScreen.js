import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator 
} from 'react-native';
import { Card, SearchBar } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const EventsScreen = ({ navigation }) => {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const { user, isAdmin, isCoach } = useAuth();

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchEvents();
    });

    return unsubscribe;
  }, [navigation]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      // Get all events from local database
      const { data, error } = await supabase.from('events').select('*').get();

      if (error) throw error;
      
      // Sort events by date (ascending)
      const sortedEvents = [...(data || [])].sort((a, b) => {
        const dateA = new Date(a.event_date || 0);
        const dateB = new Date(b.event_date || 0);
        return dateA - dateB;
      });
      
      console.log('Fetched events:', sortedEvents);
      setEvents(sortedEvents || []);
      setFilteredEvents(sortedEvents || []);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const handleSearch = (text) => {
    setSearch(text);
    
    if (text) {
      const filtered = events.filter(
        event => {
          const searchText = text.toLowerCase();
          return (
            event.name.toLowerCase().includes(searchText) ||
            event.location.toLowerCase().includes(searchText) ||
            event.description.toLowerCase().includes(searchText)
          );
        }
      );
      setFilteredEvents(filtered);
    } else {
      setFilteredEvents(events);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const isUpcoming = (dateString) => {
    if (!dateString) return false;
    const eventDate = new Date(dateString);
    const today = new Date();
    return eventDate >= today;
  };

  const renderEventItem = ({ item }) => {
    const upcoming = isUpcoming(item.event_date);
    
    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('EventDetails', { eventId: item.id })}
      >
        <Card containerStyle={[
          styles.card, 
          upcoming ? styles.upcomingCard : styles.pastCard
        ]}>
          {upcoming && (
            <View style={styles.upcomingBadge}>
              <Text style={styles.upcomingBadgeText}>Upcoming</Text>
            </View>
          )}
          
          <Text style={styles.eventName}>{item.name}</Text>
          
          <View style={styles.eventDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
              <Text style={styles.detailText}>{formatDate(item.event_date)}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.primary} />
              <Text style={styles.detailText}>{item.location}</Text>
            </View>
            
            {item.event_type && (
              <View style={styles.detailRow}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.primary} />
                <Text style={styles.detailText}>{item.event_type}</Text>
              </View>
            )}
          </View>
          
          <Text 
            style={styles.description}
            numberOfLines={2}
          >
            {item.description}
          </Text>
          
          <TouchableOpacity style={styles.viewButton}>
            <Text style={styles.viewButtonText}>View Details</Text>
          </TouchableOpacity>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SearchBar
        placeholder="Search events..."
        onChangeText={handleSearch}
        value={search}
        containerStyle={styles.searchContainer}
        inputContainerStyle={styles.searchInputContainer}
        lightTheme
        round
      />

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderEventItem}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No events found</Text>
            </View>
          }
        />
      )}

      {isAdmin() && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('EventRegistration')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchContainer: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderBottomWidth: 0,
    paddingHorizontal: SIZES.medium,
    marginBottom: SIZES.small,
  },
  searchInputContainer: {
    backgroundColor: '#F0F0F0',
    borderRadius: SIZES.base,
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
  upcomingCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  pastCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.textLight,
  },
  upcomingBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  upcomingBadgeText: {
    color: COLORS.background,
    fontSize: SIZES.small,
    fontWeight: 'bold',
  },
  eventName: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.small,
  },
  eventDetails: {
    marginBottom: SIZES.small,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginLeft: 8,
  },
  description: {
    fontSize: SIZES.font,
    color: COLORS.text,
    marginBottom: SIZES.medium,
  },
  viewButton: {
    backgroundColor: COLORS.primary,
    padding: SIZES.base,
    borderRadius: SIZES.base,
    alignItems: 'center',
  },
  viewButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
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
});

export default EventsScreen;
