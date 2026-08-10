import 'package:flutter/material.dart';
import 'API_Interactions/authentication_service.dart';
import 'Pages/login_page.dart';
import 'Pages/announcements_home.dart';

void main() {
  runApp(MyApp());
}

class MyApp extends StatelessWidget {
  final AuthService _authService = AuthService();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AdmiNexus',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        // Main colors for your app.
        primarySwatch: Colors.blue,
        scaffoldBackgroundColor: Colors.white,
        cardColor: Colors.blue.shade50,
        dividerColor: Colors.transparent,
        // Define the overall color scheme.
        colorScheme: ColorScheme.light(
          primary: Colors.blue,
          secondary: Colors.blue.shade700,
          surface: Colors.white,
        ),
        // Style for ListTile widgets.
        listTileTheme: ListTileThemeData(
          tileColor: Colors.blue.shade50,
          textColor: Colors.blue.shade900,
        ),
        // Styling for ExpansionTile widgets.
        expansionTileTheme: ExpansionTileThemeData(
          backgroundColor: Colors.blue.shade50,
          collapsedBackgroundColor: Colors.blue.shade100,
          iconColor: Colors.blue,
          textColor: Colors.blue.shade900,
        ),
        // Card styling.
        cardTheme: CardTheme(
          color: Colors.blue.shade50,
          elevation: 2,
          shadowColor: Colors.blue.withOpacity(0.1),
        ),
      ),
      // Check if the user is already logged in (using your AuthService.isLoggedIn method).
      home: FutureBuilder<bool>(
        future: _authService.isLoggedIn(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            // Display a loading indicator while checking for a saved session.
            return Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
          }
          if (snapshot.hasData && snapshot.data == true) {
            // If a session exists, navigate directly to HomePage (your announcements home).
            return HomePage();
          }
          // Otherwise, show your LoginPage.
          return LoginPage();
        },
      ),
    );
  }
}
