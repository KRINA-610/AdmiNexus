import 'dart:async';
import 'package:edunexus/Pages/login_page.dart';
import 'package:flutter/material.dart';
import '../Components/list_view_builder.dart';
import '../API_Interactions/api_service.dart'; // API service
import '../utils/search_service.dart';
import 'error_connection.dart';
import 'starred_items.dart';
import '../API_Interactions/authentication_service.dart';

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Your App',
      theme: ThemeData(
        primarySwatch: Colors.blue, // Force blue theme
        scaffoldBackgroundColor: Colors.white, // White background
        cardColor: Colors.blue.shade50, // Light blue background for cards
        dividerColor: Colors.transparent, // Removes unnecessary dividers

        colorScheme: ColorScheme.light(
          primary: Colors.blue, // Primary color
          secondary: Colors.blue.shade700, // Secondary color
          surface: Colors.white, // Use white as surface
        ),

        listTileTheme: ListTileThemeData(
          tileColor: Colors.blue.shade50, // Light blue for tiles
          textColor: Colors.blue.shade900, // Dark blue text
        ),

        expansionTileTheme: ExpansionTileThemeData(
          backgroundColor: Colors.blue.shade50,
          collapsedBackgroundColor: Colors.blue.shade100,
          iconColor: Colors.blue,
          textColor: Colors.blue.shade900,
        ),

        cardTheme: CardTheme(
          color: Colors.blue.shade50,
          elevation: 2,
          shadowColor: Colors.blue.withOpacity(0.1),
        ),
      ),
      home: HomePage(),
      debugShowCheckedModeBanner: false,
    );
  }
}

class HomePage extends StatefulWidget {
  @override
  _HomePageState createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final ApiService apiService = ApiService();
  List<dynamic> records = [];
  List<Map<String, dynamic>> starredItems = [];
  List<dynamic> filteredRecords = [];
  TextEditingController searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    fetchData();
  }

  Future<void> fetchData() async {
    int retries = 0;
    const int maxRetries = 20;

    Timer.periodic(Duration(seconds: 5), (timer) async {
      retries++;
      try {
        List<dynamic> data = await apiService.fetchRecords();
        if (data.isNotEmpty) {
          setState(() {
            records = data;
            filteredRecords = data;
          });
          timer.cancel();
        }
      } catch (e) {
        print("Error on attempt $retries: $e");
      }

      if (retries >= maxRetries) {
        timer.cancel();
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(
            builder:
                (context) => ErrorConnection(
                  message: "Failed to connect.\nPlease try again later.",
                ),
          ),
        );
      }
    });
  }

  void handleSearch(String query) {
    setState(() {
      filteredRecords = SearchLogic.search(records, query);
    });
  }

  void toggleStar(Map<String, dynamic> record) {
    setState(() {
      if (starredItems.contains(record)) {
        starredItems.remove(record);
      } else {
        starredItems.add(record);
      }
    });
  }

  bool isStarred(Map<String, dynamic> record) {
    return starredItems.contains(record);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Announcements")),
      drawer: Drawer(
        // Set the overall background color of the drawer.
        backgroundColor: Colors.blue.shade50,
        child: ListView(
          padding:
              EdgeInsets.zero, // Remove default padding for a flush layout.
          children: [
            // Drawer header with a custom background and centered title.
            DrawerHeader(
              decoration: BoxDecoration(color: Colors.blue.shade50),
              child: Center(
                child: Text(
                  "AdmiNexus",
                  style: TextStyle(fontSize: 24, color: Colors.blue.shade900),
                ),
              ),
            ),
            // First list tile: Starred Items.
            ListTile(
              title: Text(
                "Starred Items",
                style: TextStyle(color: Colors.blue.shade900),
              ),
              trailing: Icon(Icons.star, color: Colors.amber),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => StarredItemsScreen(starredItems),
                  ),
                );
              },
            ),
            // Second list tile: Logout.
            ListTile(
              title: Text(
                "Logout",
                style: TextStyle(color: Colors.blue.shade900),
              ),
              trailing: Icon(Icons.logout, color: Colors.blue[200]),
              onTap: () {
                final authService = AuthService();
                authService.logout();
                Navigator.pushReplacement(
                  context,
                  MaterialPageRoute(builder: (context) => LoginPage()),
                );
              },
            ),
          ],
        ),
      ),
      body:
          (records.isEmpty)
              ? Center(child: CircularProgressIndicator())
              : Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: TextField(
                      controller: searchController,
                      onChanged: handleSearch,
                      decoration: InputDecoration(
                        hintText: "Search by Institution Name or State",
                        prefixIcon: Icon(Icons.search),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(25),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: ListView.builder(
                      itemCount: filteredRecords.length,
                      itemBuilder: (context, index) {
                        final record = filteredRecords[index];
                        return Container(
                          margin: EdgeInsets.all(10),
                          // Use a Container with BoxDecoration to set background & rounded corners.
                          decoration: BoxDecoration(
                            color:
                                Colors.blue.shade50, // Use the theme card color
                            borderRadius: BorderRadius.circular(15),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.grey.withOpacity(0.1),
                                spreadRadius: 1,
                                blurRadius: 2,
                                offset: Offset(0, 1),
                              ),
                            ],
                          ),
                          // Clip the child content to the same rounded edges.
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(15),
                            clipBehavior: Clip.hardEdge,
                            child: Material(
                              color: Colors.transparent,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  ...buildListTiles(
                                    record,
                                    toggleStar: toggleStar,
                                    isStarred: isStarred(record),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
    );
  }
}
