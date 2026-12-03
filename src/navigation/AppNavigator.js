import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createDrawerNavigator } from "@react-navigation/drawer";

import DrawerContent from "./DrawerContent";

import SplashScreen from "../screens/SplashScreen";
import OnboardingScreen from "../screens/OnboardingScreen";
import SignInScreen from "../screens/SignInScreen";
import SignUpScreen from "../screens/SignUpScreen";
import VerificationScreen from "../screens/VerificationScreen";
import ResetPasswordScreen from "../screens/ResetPasswordScreen";
import HomeScreen from "../screens/HomeScreen";
import EventDetailsScreen from "../screens/EventDetailsScreen";
import SearchScreen from "../screens/SearchScreen";
import SeeAllEventsScreen from "../screens/SeeAllEventsScreen";
import FilterScreen from "../screens/FilterScreen";
import ProfileScreen from "../screens/ProfileScreen";
import OrganizerProfileScreen from "../screens/OrganizerProfileScreen";
import NotificationScreen from "../screens/NotificationScreen";
import InviteFriendScreen from "../screens/InviteFriendScreen";

import MapViewScreen from "../screens/MapViewScreen";
import EditProfileScreen from "../screens/EditProfileScreen";
import MyTicketsScreen from "../screens/MyTicketsScreen";
import BookmarksScreen from "../screens/BookmarksScreen";
import InboxScreen from "../screens/InboxScreen";
import ChatScreen from "../screens/ChatScreen";
import CalendarScreen from "../screens/CalendarScreen";
import ContactUsScreen from "../screens/ContactUsScreen";
import SettingsScreen from "../screens/SettingsScreen";
import HelpFAQsScreen from "../screens/HelpFAQsScreen";
import SetNewPasswordScreen from "../screens/SetNewPasswordScreen";
import MyEventsScreen from "../screens/MyEventsScreen";
import CreateEditEventScreen from "../screens/CreateEditEventScreen";
import TicketDetailScreen from "../screens/TicketDetailScreen";
import ScanTicketScreen from "../screens/ScanTicketScreen";
import SelectLocationScreen from "../screens/SelectLocationScreen";
import UpgradeProScreen from "../screens/UpgradeProScreen";
import AdminDashboardScreen from "../screens/AdminDashboardScreen";
import AdminUsersScreen from "../screens/AdminUsersScreen";
import AdminEventsScreen from "../screens/AdminEventsScreen";
import AdminContactsScreen from "../screens/AdminContactsScreen";
import AdminNotifyScreen from "../screens/AdminNotifyScreen";

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function MainDrawer() {
  return (
    <Drawer.Navigator
      screenOptions={{ headerShown: false, drawerStyle: { width: "78%" } }}
      drawerContent={(props) => <DrawerContent {...props} />}
    >
      <Drawer.Screen name="HomeMain" component={HomeScreen} />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="SignIn" component={SignInScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen name="Verification" component={VerificationScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />

        <Stack.Screen name="Main" component={MainDrawer} />

        <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
        <Stack.Screen name="MapView" component={MapViewScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="SeeAllEvents" component={SeeAllEventsScreen} />
        <Stack.Screen
          name="Filter"
          component={FilterScreen}
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="OrganizerProfile" component={OrganizerProfileScreen} />
        <Stack.Screen name="Notifications" component={NotificationScreen} />
        <Stack.Screen name="InviteFriend" component={InviteFriendScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="MyTickets" component={MyTicketsScreen} />
        <Stack.Screen name="Bookmarks" component={BookmarksScreen} />
        <Stack.Screen name="Inbox" component={InboxScreen} />
        <Stack.Screen name="Chat" component={ChatScreen} />
        <Stack.Screen name="CalendarScreen" component={CalendarScreen} />
        <Stack.Screen name="ContactUs" component={ContactUsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="HelpFAQs" component={HelpFAQsScreen} />
        <Stack.Screen name="SetNewPassword" component={SetNewPasswordScreen} />
        <Stack.Screen name="MyEvents" component={MyEventsScreen} />
        <Stack.Screen name="CreateEditEvent" component={CreateEditEventScreen} />
        <Stack.Screen name="TicketDetail" component={TicketDetailScreen} />
        <Stack.Screen name="ScanTicket" component={ScanTicketScreen} />
        <Stack.Screen
          name="SelectLocation"
          component={SelectLocationScreen}
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="UpgradePro" component={UpgradeProScreen} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
        <Stack.Screen name="AdminEvents" component={AdminEventsScreen} />
        <Stack.Screen name="AdminContacts" component={AdminContactsScreen} />
        <Stack.Screen name="AdminNotify" component={AdminNotifyScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
