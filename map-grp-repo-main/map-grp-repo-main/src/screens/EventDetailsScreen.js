import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';
import { Card, Divider } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const EventDetailsScreen = ({ route, navigation }) => {
  const { eventId } = route.params;
  const [event, setEvent] = useState(null);
  const [registeredTeams, setRegisteredTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [coachTeam, setCoachTeam] = useState(null);
  const [isTeamRegistered, setIsTeamRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);

  const { user, isAdmin, isCoach } = useAuth();

  useEffect(() => {
    fetchEventDetails();
    fetchRegisteredTeams();
    if (isCoach()) {
      fetchCoachTeam();
    }
  }, [eventId]);

  useEffect(() => {
    // Check if coach's team is already registered
    if (coachTeam && registeredTeams.length > 0) {
      const teamRegistered = registeredTeams.some(team => team.id === coachTeam.id);
      setIsTeamRegistered(teamRegistered);
    }
  }, [coachTeam, registeredTeams]);

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      // Get all events
      const { data: allEvents, error: eventsError } = await supabase.from('events').select('*').get();
      
      if (eventsError) throw eventsError;
      
      // Find the event with the matching ID
      const eventData = allEvents.find(e => e.id === eventId);
      
      if (!eventData) {
        throw new Error('Event not found');
      }
      
      setEvent(eventData);
    } catch (error) {
      console.error('Error fetching event details:', error);
      Alert.alert('Error', 'Failed to load event details');
    } finally {
      setLoading(false);
    }
  };

  const fetchRegisteredTeams = async () => {
    try {
      setTeamsLoading(true);
      // Get all event registrations
      const { data: allRegistrations, error: registrationsError } = await supabase
        .from('event_registrations')
        .select('*')
        .get();
      
      if (registrationsError) throw registrationsError;
      
      // Filter registrations for this event
      const eventRegistrations = allRegistrations.filter(reg => reg.event_id === eventId);
      
      // Get all teams
      const { data: allTeams, error: teamsError } = await supabase.from('teams').select('*').get();
      
      if (teamsError) throw teamsError;
      
      // Map team data for registered teams
      const teamsData = eventRegistrations.map(registration => {
        const team = allTeams.find(t => t.id === registration.team_id);
        return team;
      }).filter(Boolean);
      
      setRegisteredTeams(teamsData);
    } catch (error) {
      console.error('Error fetching registered teams:', error);
    } finally {
      setTeamsLoading(false);
    }
  };

  const fetchCoachTeam = async () => {
    try {
      // Get coach's team
      const { data: allTeams, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .get();
      
      if (teamsError) throw teamsError;
      
      // Find the team where the current user is the coach
      const teamData = allTeams.find(team => team.coach_id === user.id);
      
      setCoachTeam(teamData);
    } catch (error) {
      console.error('Error fetching coach team:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const isRegistrationOpen = () => {
    if (!event || !event.registration_deadline) return false;
    
    const deadline = new Date(event.registration_deadline);
    const today = new Date();
    return deadline >= today;
  };

  const handleRegisterTeam = async () => {
    if (!isCoach() || !coachTeam) {
      Alert.alert('Error', 'You must be a coach with a team to register for events');
      return;
    }

    if (isTeamRegistered) {
      Alert.alert('Info', 'Your team is already registered for this event');
      return;
    }

    if (!isRegistrationOpen()) {
      Alert.alert('Error', 'Registration is closed for this event');
      return;
    }

    Alert.alert(
      'Confirm Registration',
      `Register "${coachTeam.name}" for "${event.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Register', onPress: confirmRegistration }
      ]
    );
  };

  const confirmRegistration = async () => {
    try {
      setRegistering(true);
      
      // Create registration record
      const registrationData = {
        event_id: eventId,
        team_id: coachTeam.id,
        registered_by: user.id,
        registration_date: new Date().toISOString(),
        status: 'confirmed'
      };

      const { data, error } = await supabase
        .from('event_registrations')
        .insert([registrationData])
        .select();

      if (error) throw error;

      Alert.alert(
        'Success!',
        `${coachTeam.name} has been registered for ${event.name}`,
        [{ text: 'OK', onPress: () => {
          setIsTeamRegistered(true);
          fetchRegisteredTeams(); // Refresh the registered teams list
        }}]
      );
    } catch (error) {
      console.error('Error registering team:', error);
      Alert.alert('Error', 'Failed to register team. Please try again.');
    } finally {
      setRegistering(false);
    }
  };

  const renderTeamItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('TeamDetails', { teamId: item.id })}
    >
      <View style={styles.teamItem}>
        <Text style={styles.teamName}>{item.name}</Text>
        <Text style={styles.teamCategory}>{item.category}</Text>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Event not found</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isUpcoming = new Date(event.event_date) >= new Date();

  return (
    <ScrollView style={styles.container}>
      <Card containerStyle={styles.card}>
        <View style={styles.header}>
          <Text style={styles.eventName}>{event.name}</Text>
          
          {isUpcoming && (
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>Upcoming</Text>
            </View>
          )}
        </View>
        
        <View style={styles.eventMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
            <Text style={styles.metaText}>{formatDate(event.event_date)}</Text>
          </View>
          
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={20} color={COLORS.primary} />
            <Text style={styles.metaText}>{event.location}</Text>
          </View>
          
          <View style={styles.metaItem}>
            <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.metaText}>{event.event_type}</Text>
          </View>
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Registration Information</Text>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Deadline:</Text>
            <Text style={styles.infoValue}>{formatDate(event.registration_deadline)}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status:</Text>
            <Text 
              style={[
                styles.infoValue, 
                isRegistrationOpen() ? styles.openStatus : styles.closedStatus
              ]}
            >
              {isRegistrationOpen() ? 'Open' : 'Closed'}
            </Text>
          </View>
          
          {event.max_teams && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Max Teams:</Text>
              <Text style={styles.infoValue}>{event.max_teams}</Text>
            </View>
          )}
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          
          {event.contact_person && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Contact:</Text>
              <Text style={styles.infoValue}>{event.contact_person}</Text>
            </View>
          )}
          
          {event.contact_email && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>{event.contact_email}</Text>
            </View>
          )}
          
          {event.contact_phone && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone:</Text>
              <Text style={styles.infoValue}>{event.contact_phone}</Text>
            </View>
          )}
        </View>
        
        {event.additional_info && (
          <>
            <Divider style={styles.divider} />
            
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Additional Information</Text>
              <Text style={styles.additionalInfo}>{event.additional_info}</Text>
            </View>
          </>
        )}
      </Card>

      <View style={styles.teamsSection}>
        <View style={styles.teamsSectionHeader}>
          <Text style={styles.sectionTitle}>Registered Teams</Text>
          
          {isRegistrationOpen() && (
            <>
              {isAdmin() ? (
                <TouchableOpacity
                  style={styles.registerButton}
                  onPress={() => Alert.alert('Info', 'Admin team selection will be implemented in future updates')}
                >
                  <Ionicons name="add" size={16} color={COLORS.background} />
                  <Text style={styles.registerButtonText}>Register Team</Text>
                </TouchableOpacity>
              ) : isCoach() && coachTeam ? (
                <TouchableOpacity
                  style={[
                    styles.registerButton,
                    isTeamRegistered && styles.registeredButton
                  ]}
                  onPress={handleRegisterTeam}
                  disabled={registering || isTeamRegistered}
                >
                  {registering ? (
                    <ActivityIndicator size="small" color={COLORS.background} />
                  ) : (
                    <>
                      <Ionicons 
                        name={isTeamRegistered ? "checkmark" : "add"} 
                        size={16} 
                        color={COLORS.background} 
                      />
                      <Text style={styles.registerButtonText}>
                        {isTeamRegistered ? 'Registered' : 'Register Team'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : isCoach() && !coachTeam ? (
                <View style={styles.noTeamNotice}>
                  <Text style={styles.noTeamText}>No team assigned</Text>
                </View>
              ) : null}
            </>
          )}
        </View>
        
        {teamsLoading ? (
          <ActivityIndicator size="small" color={COLORS.primary} style={styles.teamsLoader} />
        ) : registeredTeams.length > 0 ? (
          <FlatList
            data={registeredTeams}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderTeamItem}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyTeamsContainer}>
            <Text style={styles.emptyTeamsText}>No teams registered yet</Text>
            
            {isRegistrationOpen() && isCoach() && coachTeam && !isTeamRegistered && (
              <TouchableOpacity
                style={styles.registerTeamButton}
                onPress={handleRegisterTeam}
                disabled={registering}
              >
                {registering ? (
                  <ActivityIndicator size="small" color={COLORS.background} />
                ) : (
                  <Text style={styles.registerTeamButtonText}>Register Your Team</Text>
                )}
              </TouchableOpacity>
            )}
            
            {isCoach() && !coachTeam && (
              <Text style={styles.noTeamEmptyText}>
                You need a team to register for events. Contact an administrator.
              </Text>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.large,
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontSize: SIZES.large,
    color: COLORS.error,
    marginBottom: SIZES.medium,
  },
  backButton: {
    backgroundColor: COLORS.primary,
    padding: SIZES.medium,
    borderRadius: SIZES.base,
  },
  backButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
  },
  card: {
    borderRadius: SIZES.base,
    marginHorizontal: SIZES.medium,
    marginTop: SIZES.medium,
    marginBottom: SIZES.small,
    padding: SIZES.medium,
    ...SHADOWS.small,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SIZES.medium,
  },
  eventName: {
    fontSize: SIZES.extraLarge,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  statusBadge: {
    backgroundColor: COLORS.primary,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginLeft: SIZES.small,
  },
  statusBadgeText: {
    color: COLORS.background,
    fontSize: SIZES.small,
    fontWeight: 'bold',
  },
  eventMeta: {
    marginBottom: SIZES.medium,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.small / 2,
  },
  metaText: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginLeft: SIZES.small,
  },
  divider: {
    backgroundColor: COLORS.border,
    marginVertical: SIZES.medium,
  },
  infoSection: {
    marginBottom: SIZES.small,
  },
  sectionTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.medium,
  },
  description: {
    fontSize: SIZES.font,
    color: COLORS.text,
    lineHeight: 22,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: SIZES.small,
  },
  infoLabel: {
    fontSize: SIZES.font,
    fontWeight: 'bold',
    color: COLORS.text,
    width: '35%',
  },
  infoValue: {
    fontSize: SIZES.font,
    color: COLORS.text,
    flex: 1,
  },
  openStatus: {
    color: COLORS.success,
    fontWeight: 'bold',
  },
  closedStatus: {
    color: COLORS.error,
    fontWeight: 'bold',
  },
  additionalInfo: {
    fontSize: SIZES.font,
    color: COLORS.text,
    lineHeight: 22,
  },
  teamsSection: {
    marginHorizontal: SIZES.medium,
    marginVertical: SIZES.medium,
    backgroundColor: COLORS.background,
    borderRadius: SIZES.base,
    ...SHADOWS.small,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SIZES.medium,
  },
  teamsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.medium,
  },
  registerButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.medium,
    borderRadius: SIZES.base,
    alignItems: 'center',
  },
  registerButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  teamItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.medium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  teamName: {
    fontSize: SIZES.medium,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  teamCategory: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
    marginRight: SIZES.medium,
  },
  teamsLoader: {
    padding: SIZES.large,
  },
  emptyTeamsContainer: {
    padding: SIZES.large,
    alignItems: 'center',
  },
  emptyTeamsText: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginBottom: SIZES.medium,
    textAlign: 'center',
  },
  registerTeamButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.medium,
    borderRadius: SIZES.base,
  },
  registerTeamButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
  },
  noTeamNotice: {
    backgroundColor: COLORS.border,
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.medium,
    borderRadius: SIZES.base,
  },
  noTeamText: {
    fontSize: SIZES.small,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  noTeamEmptyText: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: SIZES.small,
  },
  registeredButton: {
    backgroundColor: COLORS.success || '#4CAF50',
  },
});

export default EventDetailsScreen;
