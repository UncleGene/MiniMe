// Package greeter builds greetings.
package greeter

// Greet returns a greeting for name.
func Greet(name string) string {
	return "Hello, " + name
}

// Farewell returns a goodbye for name.
func Farewell(name string) string {
	return "Goodbye, " + name
}
