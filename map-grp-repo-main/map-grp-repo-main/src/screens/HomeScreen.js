import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import { Card } from 'react-native-elements';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const HomeScreen = ({ navigation }) => {
  const [recentEvents, setRecentEvents] = useState([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const { user, logout, isAdmin } = useAuth();

  useEffect(() => {
    fetchRecentData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchRecentData();
    });

    return unsubscribe;
  }, [navigation]);

  const fetchRecentData = async () => {
    try {
      // Fetch recent events
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);

      if (eventsError) throw eventsError;

      // Fetch recent announcements
      const { data: announcements, error: announcementsError } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);

      if (announcementsError) throw announcementsError;

      setRecentEvents(events || []);
      setRecentAnnouncements(announcements || []);
    } catch (error) {
      console.error('Error fetching recent data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Image 
          source={require('../../assets/adaptive-icon.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Namibia Hockey Union</Text>
        <Text style={styles.subtitle}>
          Welcome back, {user?.name || user?.username}!
        </Text>
        <View style={styles.userRoleContainer}>
          <Ionicons 
            name={isAdmin() ? 'shield-checkmark' : 'people'} 
            size={16} 
            color={COLORS.primary} 
          />
          <Text style={styles.roleText}>
            {isAdmin() ? 'Administrator' : 'Coach'}
          </Text>
        </View>
      </View>

      <View style={styles.quickActions}>
        {isAdmin() && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('TeamsTab', { screen: 'TeamRegistration' })}
          >
            <Text style={styles.actionButtonText}>Create Team</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => navigation.navigate('PlayersTab', { screen: 'PlayerRegistration' })}
        >
          <Text style={styles.actionButtonText}>
            {isAdmin() ? 'Register Player' : 'Add Player'}
          </Text>
        </TouchableOpacity>
        
        {isAdmin() && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('EventsTab', { screen: 'EventRegistration' })}
          >
            <Text style={styles.actionButtonText}>Create Event</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Events</Text>
        {loading ? (
          <Text style={styles.loadingText}>Loading events...</Text>
        ) : recentEvents.length > 0 ? (
          recentEvents.map((event) => (
            <Card key={event.id} containerStyle={styles.card}>
              <Card.Title style={styles.cardTitle}>{event.name}</Card.Title>
              <Card.Divider />
              <Text style={styles.cardText}>Date: {new Date(event.event_date).toLocaleDateString()}</Text>
              <Text style={styles.cardText}>Location: {event.location}</Text>
              <TouchableOpacity 
                style={styles.viewButton}
                onPress={() => navigation.navigate('EventsTab', { 
                  screen: 'EventDetails', 
                  params: { eventId: event.id } 
                })}
              >
                <Text style={styles.viewButtonText}>View Details</Text>
              </TouchableOpacity>
            </Card>
          ))
        ) : (
          <Text style={styles.emptyText}>No upcoming events</Text>
        )}
        
        <TouchableOpacity 
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('EventsTab')}
        >
          <Text style={styles.viewAllButtonText}>View All Events</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Announcements</Text>
        {loading ? (
          <Text style={styles.loadingText}>Loading announcements...</Text>
        ) : recentAnnouncements.length > 0 ? (
          recentAnnouncements.map((announcement) => (
            <Card key={announcement.id} containerStyle={styles.card}>
              <Card.Title style={styles.cardTitle}>{announcement.title}</Card.Title>
              <Card.Divider />
              <Text style={styles.cardText}>{announcement.message}</Text>
              <Text style={styles.dateText}>
                {new Date(announcement.created_at).toLocaleDateString()}
              </Text>
            </Card>
          ))
        ) : (
          <Text style={styles.emptyText}>No recent announcements</Text>
        )}
        
        <TouchableOpacity 
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('AnnouncementsTab')}
        >
          <Text style={styles.viewAllButtonText}>View All Announcements</Text>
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
  header: {
    alignItems: 'center',
    padding: SIZES.medium,
    marginBottom: SIZES.base,
  },
  logo: {
    width: 100,
    height: 100,
  },
  title: {
    fontSize: SIZES.extraLarge,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginTop: SIZES.base,
  },
  subtitle: {
    fontSize: SIZES.medium,
    color: COLORS.textLight,
    marginTop: SIZES.base,
  },
  userRoleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SIZES.base,
  },
  roleText: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
    marginLeft: SIZES.base,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: SIZES.base,
    marginBottom: SIZES.medium,
  },
  actionButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.medium,
    borderRadius: SIZES.base,
    ...SHADOWS.small,
  },
  actionButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: SIZES.small,
    textAlign: 'center',
  },
  section: {
    padding: SIZES.medium,
    marginBottom: SIZES.medium,
  },
  sectionTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.medium,
  },
  card: {
    borderRadius: SIZES.base,
    marginBottom: SIZES.medium,
    ...SHADOWS.small,
    borderColor: COLORS.border,
  },
  cardTitle: {
    color: COLORS.primary,
    fontSize: SIZES.medium,
  },
  cardText: {
    fontSize: SIZES.font,
    color: COLORS.text,
    marginBottom: SIZES.base,
  },
  dateText: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
    textAlign: 'right',
    marginTop: SIZES.base,
  },
  viewButton: {
    backgroundColor: COLORS.primary,
    padding: SIZES.base,
    borderRadius: SIZES.base,
    alignItems: 'center',
    marginTop: SIZES.base,
  },
  viewButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
  },
  viewAllButton: {
    alignItems: 'center',
    marginTop: SIZES.base,
  },
  viewAllButtonText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: SIZES.medium,
  },
  loadingText: {
    textAlign: 'center',
    padding: SIZES.medium,
    color: COLORS.textLight,
  },
  emptyText: {
    textAlign: 'center',
    padding: SIZES.medium,
    color: COLORS.textLight,
    fontStyle: 'italic',
  },
});

export default HomeScreen;
